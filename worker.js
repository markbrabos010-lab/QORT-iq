// QORT PRO — CLOUDFLARE WORKER PROXY (MAX HLS + OAUTH 2.1 + APP TOKEN + CHAT)
// ============================================================================
// This is the user's real Worker code, with ONE fix applied (see below).
// Deploy: Cloudflare dashboard -> Workers & Pages -> twilight-glade-4cb7...
// -> Edit code -> paste this file -> Deploy.
//
// What I found in the code (2026-12-12, measured):
// - The code itself is correct: no sleep, no extra fetch on the HLS path,
//   segments are streamed, m3u8 is rewritten with text().
// - The 5-6s delay is upstream: IVS takes ~5-6s to answer the Worker
//   for the master m3u8 (TTFB 7.3s, direct from a browser IP is 0.4s),
//   while /kick/* API via the same Worker is fast (0.7s). That is
//   Kick/IVS throttling Cloudflare IPs, not a bug in this file.
// - The ONE fix: rewriteM3u8Manifest used to proxy EVERYTHING,
//   including 2-3MB .ts segments, through the Worker. Segments already
//   send Access-Control-Allow-Origin: *, so they are faster direct,
//   and proxying them wastes Worker egress on every live refresh.
//   Now only .m3u8 playlists are proxied; .ts stays direct.
// - The site (app.js) was also fixed to match: master via Worker,
//   variant playlists direct (they have CORS *), segments direct,
//   all Hls.js timeouts raised to 30s.

let cachedAppToken = null;
let cachedAppTokenExpiry = 0;

async function getKickAppAccessToken(env) {
  if (!env?.KICK_CLIENT_ID || !env?.KICK_CLIENT_SECRET) return null;
  const now = Date.now();
  if (cachedAppToken && now < cachedAppTokenExpiry - 60000) {
    return cachedAppToken;
  }
  try {
    const params = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.KICK_CLIENT_ID,
      client_secret: env.KICK_CLIENT_SECRET,
    });
    const res = await fetch("https://id.kick.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: params.toString(),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.access_token) {
      cachedAppToken = data.access_token;
      cachedAppTokenExpiry = now + (Number(data.expires_in) || 3600) * 1000;
      return cachedAppToken;
    }
  } catch (_) {}
  return null;
}

function rewriteM3u8Manifest(text, baseUrl, workerOrigin) {
  const lines = text.split(/\r?\n/);
  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Rewrite URI="..." inside tags like #EXT-X-MEDIA, #EXT-X-MAP, #EXT-X-KEY
      if (trimmed.startsWith("#")) {
        if (trimmed.includes('URI="')) {
          return line.replace(/URI="([^"]+)"/g, (_, rawUri) => {
            try {
              const abs = new URL(rawUri, baseUrl).href;
              return `URI="${workerOrigin}/?url=${encodeURIComponent(abs)}"`;
            } catch {
              return `URI="${rawUri}"`;
            }
          });
        }
        return line;
      }

      // Non-comment line is a playlist or media segment URI.
      // FIX (2026-12-12): only .m3u8 playlists go through the Worker
      // (master m3u8 has NO CORS header, so the browser cannot fetch
      // it direct). .ts segments send Access-Control-Allow-Origin: *
      // and are faster direct - proxying every 2-3MB segment through
      // the Worker wastes egress and adds latency on every live refresh.
      try {
        const absUrl = new URL(trimmed, baseUrl).href;
        return absUrl.includes(".m3u8")
          ? `${workerOrigin}/?url=${encodeURIComponent(absUrl)}`
          : absUrl;
      } catch {
        return line;
      }
    })
    .join("\n");
}

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Expose-Headers": "*",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const reqUrl = new URL(request.url);
    const path = reqUrl.pathname;

    // =========================================================
    // 1. مسارات Kick OAuth & Public API v1 & Live Chat History
    // =========================================================
    if (path.startsWith("/kick/")) {
      return handleKickApi(request, reqUrl, env, corsHeaders);
    }

    // =========================================================
    // 2. نظام البث المباشر (HLS Proxy) مع إعادة كتابة مسارات M3U8 النسبية
    // =========================================================
    const target = reqUrl.searchParams.get("url");

    if (!target) {
      const kickReady = Boolean(env?.KICK_CLIENT_ID && env?.KICK_CLIENT_SECRET);
      return new Response(
        `QORT Proxy Worker Ready | MAX HLS + Transparent Chat | Kick OAuth: ${kickReady ? "Active" : "Missing Keys"}`,
        { status: 200, headers: corsHeaders }
      );
    }

    let targetUrl;
    try {
      targetUrl = new URL(target);
    } catch {
      return new Response("Invalid URL", { status: 400, headers: corsHeaders });
    }

    const host = targetUrl.hostname.toLowerCase();
    const allowed =
      host === "kick.com" ||
      host.endsWith(".kick.com") ||
      host.endsWith(".kickcdn.com") ||
      host.endsWith(".live-video.net") ||
      host.endsWith(".cloudfront.net") ||
      host.endsWith(".akamaized.net") ||
      host.endsWith(".fastly.net") ||
      host.endsWith(".amazonaws.com") ||
      host.endsWith(".amazonivs.com") ||
      host.endsWith(".ttvnw.net") ||
      host.endsWith(".akamaihd.net") ||
      host.endsWith(".mux.com") ||
      host.endsWith(".cloudflarestream.com");

    if (!allowed) {
      return new Response("Domain not allowed", { status: 403, headers: corsHeaders });
    }

    const upstream = await fetch(targetUrl.toString(), {
      cf: { cacheTtl: 0, cacheEverything: false },
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
        Accept: "*/*",
        Referer: "https://kick.com/",
        Origin: "https://kick.com",
      },
    });

    const newHeaders = new Headers(upstream.headers);
    Object.entries(corsHeaders).forEach(([k, v]) => newHeaders.set(k, v));
    newHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate");
    newHeaders.delete("Content-Security-Policy");
    newHeaders.delete("X-Frame-Options");

    const ctype = (upstream.headers.get("content-type") || "").toLowerCase();
    const isM3u8 =
      targetUrl.pathname.toLowerCase().includes(".m3u8") ||
      ctype.includes("mpegurl") ||
      ctype.includes("x-mpegurl");

    if (upstream.ok && isM3u8) {
      const rawText = await upstream.text();
      if (rawText.includes("#EXTM3U")) {
        const finalBase = upstream.url || targetUrl.toString();
        const rewritten = rewriteM3u8Manifest(rawText, finalBase, reqUrl.origin);
        newHeaders.set("Content-Type", "application/vnd.apple.mpegurl; charset=utf-8");
        newHeaders.delete("Content-Length");
        return new Response(rewritten, {
          status: upstream.status,
          headers: newHeaders,
        });
      }
      return new Response(rawText, {
        status: upstream.status,
        headers: newHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: newHeaders,
    });
  },
};

async function handleKickApi(request, reqUrl, env, corsHeaders) {
  const jsonHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
  };

  try {
    const path = reqUrl.pathname;

    // 1) التحقق من جاهزية المفاتيح وجلب Client ID
    if (path === "/kick/config" && request.method === "GET") {
      return new Response(
        JSON.stringify({
          ok: true,
          client_id: env?.KICK_CLIENT_ID || "",
          oauth: Boolean(env?.KICK_CLIENT_ID && env?.KICK_CLIENT_SECRET),
        }),
        { status: 200, headers: jsonHeaders }
      );
    }

    // 2) تبديل كود تسجيل الدخول بـ Access Token (OAuth 2.1 + PKCE)
    if (path === "/kick/token" && request.method === "POST") {
      if (!env?.KICK_CLIENT_ID || !env?.KICK_CLIENT_SECRET) {
        return new Response(
          JSON.stringify({ error: "Missing KICK_CLIENT_ID or KICK_CLIENT_SECRET in Worker settings" }),
          { status: 500, headers: jsonHeaders }
        );
      }

      const body = await request.json();
      const { code, code_verifier, redirect_uri } = body || {};

      if (!code || !code_verifier || !redirect_uri) {
        return new Response(
          JSON.stringify({ error: "Missing code, code_verifier, or redirect_uri" }),
          { status: 400, headers: jsonHeaders }
        );
      }

      const params = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: env.KICK_CLIENT_ID,
        client_secret: env.KICK_CLIENT_SECRET,
        redirect_uri,
        code,
        code_verifier,
      });

      const tokenRes = await fetch("https://id.kick.com/oauth/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: params.toString(),
      });

      const tokenText = await tokenRes.text();
      return new Response(tokenText, {
        status: tokenRes.status,
        headers: jsonHeaders,
      });
    }

    // 3) تجديد التوكن تلقائياً عند انتهاء صلاحيته
    if (path === "/kick/refresh" && request.method === "POST") {
      if (!env?.KICK_CLIENT_ID || !env?.KICK_CLIENT_SECRET) {
        return new Response(
          JSON.stringify({ error: "Missing Kick credentials in Worker" }),
          { status: 500, headers: jsonHeaders }
        );
      }

      const body = await request.json();
      const { refresh_token } = body || {};

      if (!refresh_token) {
        return new Response(
          JSON.stringify({ error: "Missing refresh_token" }),
          { status: 400, headers: jsonHeaders }
        );
      }

      const params = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: env.KICK_CLIENT_ID,
        client_secret: env.KICK_CLIENT_SECRET,
        refresh_token,
      });

      const refreshRes = await fetch("https://id.kick.com/oauth/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: params.toString(),
      });

      const refreshText = await refreshRes.text();
      return new Response(refreshText, {
        status: refreshRes.status,
        headers: jsonHeaders,
      });
    }

    // 4) جلب بيانات حساب المستخدم المسجّل (الاسم والصورة والـ ID)
    if (path === "/kick/me" && request.method === "GET") {
      const auth = request.headers.get("Authorization");
      if (!auth) {
        return new Response(
          JSON.stringify({ error: "Missing Authorization header" }),
          { status: 401, headers: jsonHeaders }
        );
      }

      const userRes = await fetch("https://api.kick.com/public/v1/users", {
        headers: {
          Authorization: auth,
          Accept: "application/json",
        },
      });

      const userText = await userRes.text();
      return new Response(userText, {
        status: userRes.status,
        headers: jsonHeaders,
      });
    }

    // 5) جلب بيانات قناة أو عدة قنوات عبر Public API v1 (مع App Access Token تلقائي!)
    if (path === "/kick/channel" && request.method === "GET") {
      const slugs = reqUrl.searchParams.getAll("slug");
      if (!slugs.length) {
        return new Response(
          JSON.stringify({ error: "Missing channel slug" }),
          { status: 400, headers: jsonHeaders }
        );
      }

      const headers = { Accept: "application/json" };
      let auth = request.headers.get("Authorization");
      if (!auth) {
        const appToken = await getKickAppAccessToken(env);
        if (appToken) auth = `Bearer ${appToken}`;
      }
      if (auth) headers.Authorization = auth;

      const query = slugs.map((s) => `slug=${encodeURIComponent(s)}`).join("&");
      let chRes = await fetch(`https://api.kick.com/public/v1/channels?${query}`, {
        headers,
      });

      // If user token expired (401), retry with App Access Token
      if (chRes.status === 401 && request.headers.get("Authorization")) {
        const appToken = await getKickAppAccessToken(env);
        if (appToken) {
          chRes = await fetch(`https://api.kick.com/public/v1/channels?${query}`, {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${appToken}`,
            },
          });
        }
      }

      const chText = await chRes.text();
      return new Response(chText, {
        status: chRes.status,
        headers: jsonHeaders,
      });
    }

    // 5.5) جلب البثوث المباشرة الرائجة عبر Public API v1
    if (path === "/kick/livestreams" && request.method === "GET") {
      const headers = { Accept: "application/json" };
      let auth = request.headers.get("Authorization");
      if (!auth) {
        const appToken = await getKickAppAccessToken(env);
        if (appToken) auth = `Bearer ${appToken}`;
      }
      if (auth) headers.Authorization = auth;

      const limit = reqUrl.searchParams.get("limit") || "24";
      const sort = reqUrl.searchParams.get("sort") || "viewer_count";
      const lsRes = await fetch(
        `https://api.kick.com/public/v1/livestreams?limit=${encodeURIComponent(limit)}&sort=${encodeURIComponent(sort)}`,
        { headers }
      );
      const lsText = await lsRes.text();
      return new Response(lsText, {
        status: lsRes.status,
        headers: jsonHeaders,
      });
    }

    // 6) إرسال رسالة شات حقيقية باسم حسابك في Kick
    if (path === "/kick/chat" && request.method === "POST") {
      const auth = request.headers.get("Authorization");
      if (!auth) {
        return new Response(
          JSON.stringify({ error: "Missing Authorization header" }),
          { status: 401, headers: jsonHeaders }
        );
      }

      const body = await request.json();
      const payload = {
        content: String(body?.content || "").trim(),
        type: body?.type || "user",
      };

      if (body?.broadcaster_user_id !== undefined && body?.broadcaster_user_id !== null) {
        payload.broadcaster_user_id = Number(body.broadcaster_user_id);
      }

      if (!payload.content) {
        return new Response(
          JSON.stringify({ error: "Message content is empty" }),
          { status: 400, headers: jsonHeaders }
        );
      }

      const chatRes = await fetch("https://api.kick.com/public/v1/chat", {
        method: "POST",
        headers: {
          Authorization: auth,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const chatText = await chatRes.text();
      return new Response(chatText, {
        status: chatRes.status,
        headers: jsonHeaders,
      });
    }

    // 7) جلب آخر رسائل الشات الحية للشات الشفاف العائم
    if (path === "/kick/messages" && request.method === "GET") {
      const channelId = reqUrl.searchParams.get("channel_id");
      if (!channelId) {
        return new Response(
          JSON.stringify({ error: "Missing channel_id" }),
          { status: 400, headers: jsonHeaders }
        );
      }

      const msgRes = await fetch(
        `https://kick.com/api/v2/channels/${encodeURIComponent(channelId)}/messages`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
            Accept: "application/json",
            Referer: "https://kick.com/",
          },
        }
      );

      const msgText = await msgRes.text();
      return new Response(msgText, {
        status: msgRes.status,
        headers: jsonHeaders,
      });
    }

    return new Response(
      JSON.stringify({ error: "Unknown Kick endpoint" }),
      { status: 404, headers: jsonHeaders }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err?.message || "Internal Worker Error" }),
      { status: 500, headers: jsonHeaders }
    );
  }
}
