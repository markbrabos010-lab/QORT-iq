// QORT HLS v2 — minimal fast proxy (test worker)
// Only job: proxy ?url= for HLS. No OAuth, no Kick API, no secrets.
// - Streams everything, no text() buffering except .m3u8 (small)
// - No Referer/Origin headers (tested: they add ~0.2s, and may trigger IVS checks)
// - Only .m3u8 is proxied back through the Worker; .ts stays direct (CORS *)
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "*",
};
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const target = url.searchParams.get("url");
    if (!target) return new Response("QORT HLS v2 OK", { headers: CORS });
    let t;
    try { t = new URL(target); } catch { return new Response("Bad url", { status: 400, headers: CORS }); }
    const res = await fetch(t.href, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36", Accept: "*/*" } });
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    const isM3u8 = t.pathname.toLowerCase().includes(".m3u8") || ct.includes("mpegurl");
    if (res.ok && isM3u8) {
      const text = await res.text();
      if (!text.includes("#EXTM3U")) return new Response(text, { status: res.status, headers: { ...CORS, "Content-Type": ct } });
      const out = text.split(/\r?\n/).map((line) => {
        const s = line.trim();
        if (!s || s.startsWith("#")) return line;
        try {
          const abs = new URL(s, t.href).href;
          return abs.includes(".m3u8") ? `${url.origin}/?url=${encodeURIComponent(abs)}` : abs;
        } catch { return line; }
      }).join("\n");
      return new Response(out, { status: res.status, headers: { ...CORS, "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "no-store" } });
    }
    return new Response(res.body, { status: res.status, headers: { ...CORS, "Content-Type": ct || "application/octet-stream", "Cache-Control": "no-store" } });
  },
};
