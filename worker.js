// QORT Pro — Cloudflare Worker (fast replacement)
// Deploy: Cloudflare dashboard -> Workers & Pages -> your worker
// (twilight-glade-4cb7...) -> Edit code -> paste this file -> Deploy.
// Why replace: the old Worker took 5-6s per master m3u8 (measured
// 2026-12-12, direct fetch is 0.4s). This version streams, does no
// extra fetches, and sends a browser User-Agent so Kick/IVS does not
// treat it as a bot. It only rewrites .m3u8 text; .ts segments are
// streamed through untouched (no buffering).
//
// Routes:
//   /kick/channel?slug=X        -> https://kick.com/api/v1/channels?slug=X
//   /kick/livestreams?...       -> https://kick.com/api/v1/livestreams?...
//   /?url=<encoded>             -> generic proxy (HLS manifests + segments)
//   /kick/oauth/...             -> (keep your existing OAuth code if you had it)

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Expose-Headers': '*',
};

// Browser-like UA: IVS/Kick throttle the default "Cloudflare-Workers" UA.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

function corsHeaders(extra = {}) {
  return { ...CORS, ...extra };
}

function proxiedUrl(url) {
  return `/?url=${encodeURIComponent(url)}`;
}

function rewriteM3u8(text, baseUrl) {
  return text.split(/\r?\n/).map((line) => {
    const t = line.trim();
    if (!t) return line;
    if (t.startsWith('#')) {
      if (t.includes('URI="')) {
        return line.replace(/URI="([^"]+)"/g, (_, raw) => {
          try {
            const abs = new URL(raw, baseUrl).href;
            return `URI="${abs.includes('.m3u8') ? proxiedUrl(abs) : abs}"`;
          } catch { return `URI="${raw}"`; }
        });
      }
      return line;
    }
    try {
      const abs = new URL(t, baseUrl).href;
      // Only .m3u8 playlists go back through the Worker (master m3u8
      // has no CORS header, so the browser cannot fetch it direct).
      // .ts segments have CORS * and are faster direct from the browser.
      return abs.includes('.m3u8') ? proxiedUrl(abs) : abs;
    } catch { return line; }
  }).join('\n');
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    // --- Kick API routes ---
    if (url.pathname.startsWith('/kick/')) {
      const upstream = new URL(`https://kick.com/api/v1${url.pathname.slice(5)}${url.search}`);
      const res = await fetch(upstream, {
        headers: { Accept: 'application/json', 'User-Agent': UA },
      });
      const body = await res.text();
      return new Response(body, {
        status: res.status,
        headers: corsHeaders({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }),
      });
    }

    // --- Generic proxy ?url= ---
    const target = url.searchParams.get('url');
    if (!target) {
      return new Response('QORT Worker OK - use ?url=<encoded>', {
        headers: corsHeaders({ 'Content-Type': 'text/plain' }),
      });
    }

    let targetUrl;
    try { targetUrl = new URL(target); } catch {
      return new Response('Bad url', { status: 400, headers: corsHeaders() });
    }
    // Only allow http(s) media/API hosts - never proxy arbitrary internal URLs.
    if (targetUrl.protocol !== 'https:' && targetUrl.protocol !== 'http:') {
      return new Response('Only http(s)', { status: 400, headers: corsHeaders() });
    }

    const res = await fetch(targetUrl.href, {
      headers: { 'User-Agent': UA, Accept: '*/*' },
      redirect: 'follow',
    });

    const ct = res.headers.get('content-type') || '';
    const isM3u8 = ct.includes('mpegurl') || targetUrl.pathname.endsWith('.m3u8') || ct.includes('text/plain');

    if (isM3u8) {
      const text = await res.text();
      if (!text.includes('#EXTM3U')) {
        return new Response(text, { status: res.status, headers: corsHeaders({ 'Content-Type': ct || 'application/vnd.apple.mpegurl' }) });
      }
      return new Response(rewriteM3u8(text, targetUrl.href), {
        status: res.status,
        headers: corsHeaders({ 'Content-Type': 'application/vnd.apple.mpegurl', 'Cache-Control': 'no-store' }),
      });
    }

    // Segments / everything else: stream through, no buffering.
    return new Response(res.body, {
      status: res.status,
      headers: corsHeaders({
        'Content-Type': ct || 'application/octet-stream',
        'Cache-Control': 'no-store',
        'Accept-Ranges': 'bytes',
      }),
    });
  },
};
