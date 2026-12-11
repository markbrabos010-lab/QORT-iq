// ============================================================================
// QORT PRO — COMPLETE ENGINE (HLS + MULTI-VIEW + DVR + CLIPS + MONTAGE)
// ============================================================================
const WORKER_PROXY = 'https://twilight-glade-4cb7.aliyaser2000aa.workers.dev';
// HLS-only Worker (minimal, no Referer/Origin, no Chrome UA needed for HLS).
const HLS_PROXY = 'https://qort-hls-v2.aliyaser2000aa.workers.dev';

// TEMPORARY HLS diagnostics (Dec 2026): the video fails in real browsers
// while curl succeeds, and we cannot open DevTools there. Record the exact
// failure (which URL won/lost, which Hls.js error) in a small on-screen box
// so it is visible in screenshots and page text. No tokens are ever logged.
// Remove once HLS is fixed.
window.__qortHlsDebug = { events: [] };
function ensureDebugBox() {
  try {
    let box = document.getElementById('qortHlsDebug');
    if (!box && document.body) {
      box = document.createElement('div');
      box.id = 'qortHlsDebug';
      box.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99999;max-width:92vw;background:rgba(0,0,0,.82);color:#7CFC00;font:11px/1.5 monospace;direction:ltr;text-align:left;padding:6px 8px;border-radius:6px;white-space:pre-wrap;pointer-events:none;';
      box.textContent = 'HLS-DBG (boot)';
      document.body.appendChild(box);
    }
    return box;
  } catch (_) { return null; }
}
function hlsDebug(msg) {
  try {
    const t = new Date().toISOString().slice(11, 19);
    const line = `[${t}] ${String(msg).slice(0, 800)}`;
    window.__qortHlsDebug.events.push(line);
    if (window.__qortHlsDebug.events.length > 30) window.__qortHlsDebug.events.shift();
    const box = ensureDebugBox();
    if (box) box.textContent = 'HLS-DBG\n' + window.__qortHlsDebug.events.join('\n');
  } catch (_) {}
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    ensureDebugBox();
    try { hlsDebug(`boot v6.1 HlsSupported=${typeof Hls !== 'undefined' && Hls.isSupported()}`); } catch (_) {}
  });
} else {
  ensureDebugBox();
  try { hlsDebug(`boot v6.1 HlsSupported=${typeof Hls !== 'undefined' && Hls.isSupported()}`); } catch (_) {}
}
// TEMPORARY diagnostics v6.5: catch any uncaught exception (e.g. a
// throw inside Hls.js tick/startLoad would silently stall the pipeline).
// v6.7: also log the STACK (top frames) - the RangeError needs the
// exact recursive function name, not just the message.
window.addEventListener('error', (e) => {
  try {
    let msg = String(e.message || e.error || e.type).slice(0, 120);
    let stk = '';
    try {
      const s = String((e.error && e.error.stack) || '');
      if (s) stk = ' :: ' + s.split('\n').slice(0, 4).join(' | ').slice(0, 600);
    } catch (_) {}
    hlsDebug(`JS-ERR ${msg}${stk}`);
  } catch (_) {}
});
window.addEventListener('unhandledrejection', (e) => {
  try {
    let msg = String(e.reason && (e.reason.message || e.reason)).slice(0, 120);
    let stk = '';
    try {
      const s = String((e.reason && e.reason.stack) || '');
      if (s) stk = ' :: ' + s.split('\n').slice(0, 4).join(' | ').slice(0, 600);
    } catch (_) {}
    hlsDebug(`JS-REJ ${msg}${stk}`);
  } catch (_) {}
});
function shortSrc(u) {  try {
    const x = new URL(u);
    if (x.hostname.includes('workers.dev')) return x.hostname.split('.')[0];
    return x.hostname;
  } catch { return 'bad-url'; }
}
const LS_KEYS = {
  FAVS: 'qort_pro_favorites_v2',
  SQUADS: 'qort_pro_squads_v2',
  HISTORY: 'qort_pro_history_v2',
  PROFILE: 'qort_pro_profile_v2',
  STATS: 'qort_pro_stats_v2',
  PREFS: 'qort_pro_prefs_v2',
  KEYS: 'qort_pro_hotkeys_v2',
  SESSION: 'qort_pro_live_session_v1'
};
let isRestoringSession = false;

const FEATURED_STREAMERS = [
  { slug: 'faisl', cat: 'irl' },
  { slug: 'sxr', cat: 'just-chatting' },
  { slug: 'shongxbong', cat: 'games' },
  { slug: 'aboflah', cat: 'games' },
  { slug: 'abod', cat: 'just-chatting' },
  { slug: 'drb7h', cat: 'games' },
  { slug: 'm7md', cat: 'irl' },
  { slug: 'xqc', cat: 'just-chatting' },
  { slug: 'trainwreckstv', cat: 'just-chatting' },
  { slug: 'adinross', cat: 'just-chatting' },
  { slug: 'westcol', cat: 'irl' },
  { slug: 'nickmercs', cat: 'sports' }
];

let currentRoom = 'home';
let roomHistoryStack = ['home'];
let currentLayout = 1;
let activeSlotIndex = 0;
let globalStreamMode = 'hls';
let smartBandwidth = true;
let chatVisible = true;
let theaterMode = false;
let currentDiscoveryCat = 'all';
let channelMetaCache = {};
let deferredInstallPrompt = null;
let wakeLockSentinel = null;
let autoDjTimer = null;

const slots = Array.from({ length: 4 }, (_, i) => ({
  index: i,
  slug: '',
  channelId: null,
  chatroomId: null,
  chatWs: null,
  chatPingTimer: null,
  chatReconnectTimer: null,
  chatPollTimer: null,
  chatSeenIds: null,
  chatQueue: null,
  chatRafPending: false,
  chatOverlayMode: 'realtime',
  chatFontSize: 13.5,
  hideBots: false,
  hls: null,
  levels: [],
  manualQuality: 'max',
  mode: 'hls',
  title: '',
  viewers: 0,
  startedAt: 0,
  isLive: false,
  avatar: '',
  hudTimer: null,
  isDraggingDvr: false
}));

let prefs = Object.assign({
  lang: 'ar',
  theme: 'green',
  oled: false,
  smartBw: true,
  defaultMode: 'hls',
  autoClipSec: 30,
  notifications: false,
  stickyMobile: false
}, JSON.parse(localStorage.getItem(LS_KEYS.PREFS) || '{}'));

let userProfile = Object.assign({
  name: 'مشاهد QORT',
  kickUser: 'qort_pro',
  bio: 'جاهز لمتابعة البثوث بأعلى جودة 1080p60',
  avatarUrl: '',
  presetIcon: ''
}, JSON.parse(localStorage.getItem(LS_KEYS.PROFILE) || '{}'));

let favorites = JSON.parse(localStorage.getItem(LS_KEYS.FAVS) || '["faisl","sxr","shongxbong","aboflah"]');
let squads = JSON.parse(localStorage.getItem(LS_KEYS.SQUADS) || '[{"name":"🔥 سهرة الشباب","channels":["faisl","sxr"]},{"name":"🎮 بطولات وألعاب","channels":["shongxbong","aboflah"]}]');
let watchHistory = JSON.parse(localStorage.getItem(LS_KEYS.HISTORY) || '[]');
let watchStats = JSON.parse(localStorage.getItem(LS_KEYS.STATS) || '{"totalSeconds":0,"byChannel":{}}');

const DEFAULT_HOTKEYS = {
  playPause: 'Space',
  mute: 'KeyM',
  fullscreen: 'KeyF',
  theater: 'KeyT',
  directClip: 'KeyC'
};
let hotkeys = Object.assign({}, DEFAULT_HOTKEYS, JSON.parse(localStorage.getItem(LS_KEYS.KEYS) || '{}'));

// ============================================================================
// 1. UTILITY & PROXY HELPERS
// ============================================================================
function savePrefs() { localStorage.setItem(LS_KEYS.PREFS, JSON.stringify(prefs)); }
function saveFavorites() { localStorage.setItem(LS_KEYS.FAVS, JSON.stringify(favorites)); }
function saveSquads() { localStorage.setItem(LS_KEYS.SQUADS, JSON.stringify(squads)); }
function saveHistory() { localStorage.setItem(LS_KEYS.HISTORY, JSON.stringify(watchHistory)); }
function saveStats() { localStorage.setItem(LS_KEYS.STATS, JSON.stringify(watchStats)); }

function showToast(msg) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast-msg';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s';
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

function setBusy(on, text = 'جاري المعالجة...') {
  const el = document.getElementById('busy');
  document.getElementById('busyText').textContent = text;
  el.classList.toggle('open', Boolean(on));
}

function extractSlug(raw) {
  if (!raw) return '';
  let s = raw.trim();
  try {
    if (s.includes('kick.com/')) {
      const u = new URL(s.startsWith('http') ? s : 'https://' + s);
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts[0] === 'popout' && parts[1]) return parts[1].toLowerCase();
      if (parts[0]) return parts[0].toLowerCase();
    }
  } catch (_) {}
  return s.replace(/^@/, '').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
}

function proxiedUrl(url) {
  return `${HLS_PROXY}/?url=${encodeURIComponent(url)}`;
}

function formatNum(n) {
  const v = Number(n) || 0;
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return String(v);
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

// ============================================================================
// 2. SMART HYBRID CORS LOADER (M3U8 RELATIVE REWRITER + AUTO SEGMENT FALLBACK)
// ============================================================================
// HLS (2026-12-12, measured): the Cloudflare Worker takes 5-6s per
// manifest (direct is 0.4s), and a live variant playlist takes 4-5s.
// Routing EVERYTHING via the Worker made first frame ~14s and broke
// live playlist polling, so the 12s timeout killed it. Hybrid is
// correct: manifest/variant via Worker (master m3u8 has NO CORS
// header, direct browser fetch is blocked), segments direct
// (they DO send Access-Control-Allow-Origin: * and are faster).
let forceFullHlsProxy = false;

function unwrapProxiedUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    if (rawUrl.startsWith(WORKER_PROXY) || rawUrl.startsWith(HLS_PROXY)) {
      const u = new URL(rawUrl);
      const inner = u.searchParams.get('url');
      if (inner) return inner;
    }
  } catch (_) {}
  return rawUrl;
}

function rewriteClientM3u8(text, baseUrl) {
  return text.split(/\r?\n/).map(line => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith('#')) {
      if (trimmed.includes('URI="')) {
        return line.replace(/URI="([^"]+)"/g, (_, rawUri) => {
          try {
            const abs = new URL(unwrapProxiedUrl(rawUri), baseUrl).href;
            const target = (abs.includes('.m3u8') || forceFullHlsProxy) ? proxiedUrl(abs) : abs;
            return `URI="${target}"`;
          } catch {
            return `URI="${rawUri}"`;
          }
        });
      }
      return line;
    }
    try {
      const abs = new URL(unwrapProxiedUrl(trimmed), baseUrl).href;
      return (abs.includes('.m3u8') || forceFullHlsProxy) ? proxiedUrl(abs) : abs;
    } catch {
      return line;
    }
  }).join('\n');
}

class HybridCorsLoader extends Hls.DefaultConfig.loader {
  constructor(config) {
    super(config);
    this._manifestCtrls = [];
  }

  abort() {
    // FIX v6.8: re-entrancy guard. The v6.7 stack trace proved this
    // method recursed to "Maximum call stack size exceeded":
    // destroy() -> abort() -> super.abort() -> FetchLoader calls
    // callbacks.onAbort -> FragmentLoader.resetLoader/reject -> the
    // stream controller destroys/aborts the loader again, re-entering
    // abort()/destroy() synchronously until the stack blows. That throw
    // killed the fragment load and left the controller stuck in
    // FRAG_LOADING forever. A second abort/destroy while one is already
    // running is now a no-op, and destroy() no longer calls this.abort()
    // (polymorphic re-entry) - it inlines the controller abort instead.
    if (this._aborting) return;
    this._aborting = true;
    try {
      (this._manifestCtrls || []).forEach(c => { try { c.abort(); } catch (_) {} });
      this._manifestCtrls = [];
    } catch (_) {}
    try { super.abort(); } catch (_) {}
    this._aborting = false;
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    try {
      (this._manifestCtrls || []).forEach(c => { try { c.abort(); } catch (_) {} });
      this._manifestCtrls = [];
    } catch (_) {}
    try { super.destroy(); } catch (_) {}
  }

  load(context, config, callbacks) {
    const rawUrl = context.url || '';
    const realUrl = unwrapProxiedUrl(rawUrl);
    const isManifest =
      context.type === 'manifest' ||
      context.type === 'level' ||
      realUrl.toLowerCase().includes('.m3u8');

    if (isManifest) {
      const tStart = performance.now();
      // RACE (2026-12-12, measured on firas): IVS randomly HANGS
      // Cloudflare IPs - same master via the new Worker took 40s+
      // (timeout) once, then 5s on retry; old Worker 4.9s. Variant
      // direct is also slow for some channels (firas 4.3s). A single
      // fetch is a lottery ticket, so race two in parallel and take
      // whichever answers first, aborting the loser:
      // - master: new Worker vs old Worker
      // - level (variant): direct vs new Worker
      const directFirst = context.type === 'level';
      const candidates = directFirst
        ? [realUrl, proxiedUrl(realUrl)]
        : [proxiedUrl(realUrl), `${WORKER_PROXY}/?url=${encodeURIComponent(realUrl)}`];
      const ctrls = candidates.map(() => new AbortController());
      this._manifestCtrls = ctrls;
      let settled = false;
      let failures = 0;
      candidates.forEach((fetchUrl, i) => {
        const label = directFirst
          ? (i === 0 ? 'direct' : shortSrc(fetchUrl))
          : shortSrc(fetchUrl);
        const t0 = performance.now();
        fetch(fetchUrl, { signal: ctrls[i].signal })
          .then(async res => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const txt = await res.text();
            if (!txt || !txt.includes('#EXTM3U')) throw new Error('Invalid M3U8 payload');
            if (settled) return;
            settled = true;
            hlsDebug(`OK ${context.type} via ${label} ${Math.round(performance.now() - t0)}ms`);
            ctrls.forEach((c, j) => { if (j !== i) { try { c.abort(); } catch (_) {} } });
            const rewritten = rewriteClientM3u8(txt, realUrl);
            const now = performance.now();
            // hls.js 1.5.15 playlist-loader onSuccess does
            // `stats.parsing.start = performance.now()` and reads
            // `stats.loading.start/first` — a stats object WITHOUT
            // `parsing`/`loading` throws "Cannot set properties of
            // undefined (setting 'start')" inside onSuccess, which
            // killed every manifest load (seen in HLS-DBG on a real
            // phone: master OK in 156ms, then this exact error).
            // Pass the full shape the built-in fetch loader creates.
            callbacks.onSuccess(
              { url: realUrl, data: rewritten },
              { aborted: false, loaded: rewritten.length, total: rewritten.length, trequest: tStart, tfirst: now, tload: now, retry: 0, bwEstimate: 8000000, loading: { first: tStart, start: tStart, total: rewritten.length, end: now }, parsing: { start: 0, end: 0 } },
              context, null
            );
          })
          .catch(err => {
            if (err?.name === 'AbortError') return;
            hlsDebug(`FAIL ${context.type} ${label} ${Math.round(performance.now() - t0)}ms: ${err?.message || 'err'}`);
            failures++;
            if (failures >= candidates.length && !settled) {
              settled = true;
              hlsDebug(`ALL-FAIL ${context.type}`);
              callbacks.onError({ code: 0, text: err?.message || 'Manifest load failed' }, context, null, null);
            }
          });
      });
      return;
    }

    if (forceFullHlsProxy && !rawUrl.startsWith(HLS_PROXY)) {
      context.url = proxiedUrl(realUrl);
    } else {
      context.url = realUrl;
    }
    super.load(context, config, callbacks);
  }
}

// ============================================================================
// 3. I18N (ARABIC / ENGLISH) & THEME
// ============================================================================
const I18N = {
  ar: {
    btn_back: 'رجوع',
    btn_back_home: '→ الرئيسية',
    nav_home: '🏠 الرئيسية',
    nav_live: '📺 البث',
    nav_favorites: '❤️ المفضلة',
    nav_clips: '🎞️ الكليبات',
    nav_settings: '⚙️ الإعدادات',
    search_placeholder: 'ابحث عن ستريمر أو رابط Kick...',
    install_app: '📲 تثبيت',
    install_app_full: '📲 تثبيت التطبيق',
    status_ready: 'جاهز',
    my_account: 'حسابي',
    hero_subtitle: 'تصفح البثوث الحية بجودة 1080p60 مباشرة أو انتقل لغرفة المشاهدة المتعددة',
    enter_live_room: '📺 دخول غرفة البث',
    refresh_streams: '🔄 تحديث البثوث',
    recently_watched: '🕒 شاهدت مؤخراً:',
    live_now_title: '🔥 بثوث مباشرة الآن',
    auto_refresh_note: 'تحديث تلقائي كل دقيقة',
    discover_title: '🧭 اكتشف البثوث الرائجة والأقسام',
    refresh_discover: '🔄 تحديث الاكتشاف',
    cat_all: '🔥 الكل',
    cat_chatting: '💬 سوالف (Just Chatting)',
    cat_irl: '🌍 حياة واقعية (IRL)',
    cat_games: '🎮 ألعاب (Games)',
    cat_sports: '⚽ رياضة وبطولات',
    top_creators_title: '🌟 أشهر صُنّاع المحتوى على Kick',
    manage_favorites: 'إدارة المفضلة ←',
    add_channel_placeholder: 'قناة للشاشة النشطة...',
    btn_play: '▶ تشغيل',
    btn_add_fav: '＋ مفضلة',
    layout_1: '1 شاشة',
    layout_2: '2 شاشات',
    layout_spotlight: 'تركيز',
    layout_4: '4 شاشات',
    btn_smart_bw: '📶 توفير ذكي',
    btn_pip: '🖼️ نافذة عائمة',
    btn_wakelock: '☀️ منع القفل',
    btn_hide_chat: '💬 الشات',
    btn_theater: '🖥️ مسرح',
    btn_fullscreen: '⛶ تكبير',
    btn_more_tools: '🎛️ أدوات',
    btn_direct_clip: '⚡ قص فوري (DVR)',
    btn_record: '● تسجيل',
    btn_marker: '🚩 لحظة',
    btn_save_autoclip: '✂️ حفظ اللقطة',
    btn_upload: '⬆ رفع',
    btn_go_live: '🔴 العودة للمباشر',
    btn_clip_buffer: '✂️ قص من البث',
    no_channel_selected: 'لم يتم اختيار قناة بعد — اختر ستريمر من الرئيسية أو اكتب اسمه بالأعلى',
    btn_sync_streams: '⏱️ مزامنة البثوث',
    sync_title: '⏱️ مُزامِن البثوث:',
    btn_sync_all: '🔄 تحديث الكل معاً',
    chat_header: '💬 الدردشة',
    chat_empty: 'سيظهر شات القناة النشطة هنا تلقائياً',
    quick_squads: '📁 مجموعات سريعة:',
    squads_title: '📁 مجموعات التشغيل المتعدد (Squads)',
    btn_new_squad: '＋ إنشاء مجموعة جديدة',
    fav_streamers_title: '❤️ الستريمرز المفضلون',
    fav_add_placeholder: 'اسم الستريمر لإضافته...',
    btn_add: '＋ إضافة',
    btn_refresh: '🔄 تحديث',
    clips_studio_title: '🎞️ استوديو ومكتبة الكليبات',
    btn_montage: '🎬 صانع المونتاج',
    btn_upload_video: '⬆ رفع فيديو',
    clips_filter_placeholder: '🔍 تصفية بالاسم أو الستريمر...',
    dock_home: 'الرئيسية',
    dock_live: 'البث',
    dock_favorites: 'المفضلة',
    dock_clips: 'الكليبات',
    dock_settings: 'الإعدادات'
  },
  en: {
    btn_back: 'Back',
    btn_back_home: '← Home',
    nav_home: '🏠 Home',
    nav_live: '📺 Live',
    nav_favorites: '❤️ Favorites',
    nav_clips: '🎞️ Clips',
    nav_settings: '⚙️ Settings',
    search_placeholder: 'Search streamer or paste Kick URL...',
    install_app: '📲 Install',
    install_app_full: '📲 Install App',
    status_ready: 'Ready',
    my_account: 'Account',
    hero_subtitle: 'Watch live Kick streams in 1080p60 or launch the 4-screen Multi-View studio',
    enter_live_room: '📺 Enter Live Stage',
    refresh_streams: '🔄 Refresh Streams',
    recently_watched: '🕒 Recently Watched:',
    live_now_title: '🔥 Live Right Now',
    auto_refresh_note: 'Auto-refreshes every minute',
    discover_title: '🧭 Discover Trending Categories',
    refresh_discover: '🔄 Refresh Discovery',
    cat_all: '🔥 All',
    cat_chatting: '💬 Just Chatting',
    cat_irl: '🌍 IRL',
    cat_games: '🎮 Games',
    cat_sports: '⚽ Sports',
    top_creators_title: '🌟 Top Kick Creators',
    manage_favorites: 'Manage Favorites →',
    add_channel_placeholder: 'Channel for active screen...',
    btn_play: '▶ Play',
    btn_add_fav: '＋ Favorite',
    layout_1: '1 Screen',
    layout_2: '2 Screens',
    layout_spotlight: 'Spotlight',
    layout_4: '4 Screens',
    btn_smart_bw: '📶 Smart BW',
    btn_pip: '🖼️ PiP Window',
    btn_wakelock: '☀️ Wake Lock',
    btn_hide_chat: '💬 Chat',
    btn_theater: '🖥️ Theater',
    btn_fullscreen: '⛶ Fullscreen',
    btn_more_tools: '🎛️ Tools',
    btn_direct_clip: '⚡ Instant DVR Clip',
    btn_record: '● Record',
    btn_marker: '🚩 Marker',
    btn_save_autoclip: '✂️ Save Clip',
    btn_upload: '⬆ Upload',
    btn_go_live: '🔴 Go Live',
    btn_clip_buffer: '✂️ Clip Buffer',
    no_channel_selected: 'No channel selected — pick a streamer from Home or search above',
    btn_sync_streams: '⏱️ Sync Streams',
    sync_title: '⏱️ Stream Sync:',
    btn_sync_all: '🔄 Sync Reload All',
    chat_header: '💬 Stream Chat',
    chat_empty: 'Active channel chat will appear here automatically',
    quick_squads: '📁 Quick Squads:',
    squads_title: '📁 Multi-View Squads',
    btn_new_squad: '＋ New Squad',
    fav_streamers_title: '❤️ Favorite Streamers',
    fav_add_placeholder: 'Streamer username...',
    btn_add: '＋ Add',
    btn_refresh: '🔄 Refresh',
    clips_studio_title: '🎞️ Clips & Montage Studio',
    btn_montage: '🎬 Montage Maker',
    btn_upload_video: '⬆ Upload Video',
    clips_filter_placeholder: '🔍 Filter by title or streamer...',
    dock_home: 'Home',
    dock_live: 'Live',
    dock_favorites: 'Favorites',
    dock_clips: 'Clips',
    dock_settings: 'Settings'
  }
};

function setLanguage(lang) {
  prefs.lang = lang === 'en' ? 'en' : 'ar';
  savePrefs();
  document.documentElement.lang = prefs.lang;
  document.documentElement.dir = prefs.lang === 'ar' ? 'rtl' : 'ltr';
  document.getElementById('langToggleBtn').textContent = prefs.lang === 'ar' ? '🌐 EN' : '🌐 عربي';
  const arrow = document.getElementById('backArrowIcon');
  if (arrow) arrow.textContent = prefs.lang === 'ar' ? '→' : '←';
  const sel = document.getElementById('settingsLangSelect');
  if (sel) sel.value = prefs.lang;

  const dict = I18N[prefs.lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (dict[k]) el.textContent = dict[k];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const k = el.getAttribute('data-i18n-placeholder');
    if (dict[k]) el.placeholder = dict[k];
  });
}

function toggleLanguage() {
  setLanguage(prefs.lang === 'ar' ? 'en' : 'ar');
}

function setTheme(themeName, dotEl) {
  prefs.theme = themeName;
  savePrefs();
  document.body.classList.remove('theme-blue', 'theme-purple', 'theme-red');
  if (themeName !== 'green') document.body.classList.add(`theme-${themeName}`);
  document.querySelectorAll('.theme-dot').forEach(d => d.classList.remove('active'));
  if (dotEl) dotEl.classList.add('active');
}

function toggleOled() {
  prefs.oled = !prefs.oled;
  savePrefs();
  document.body.classList.toggle('oled-mode', prefs.oled);
  document.getElementById('oledBtn').classList.toggle('active', prefs.oled);
  document.getElementById('metaThemeColor').content = prefs.oled ? '#000000' : '#0b0e0f';
}

// ============================================================================
// 4. NAVIGATION, BACK BUTTON & BROWSER HISTORY
// ============================================================================
function updateBackButtonVisibility() {
  const backBtn = document.getElementById('headerBackBtn');
  if (backBtn) {
    backBtn.classList.toggle('visible', currentRoom !== 'home');
  }
  document.body.classList.toggle('in-live-room', currentRoom === 'live');
}

function buildSessionHash(roomOverride) {
  const r = roomOverride || currentRoom || 'home';
  if (r === 'live') {
    const activeChannels = slots.map(s => s.slug || '');
    if (activeChannels.some(Boolean)) {
      const params = new URLSearchParams();
      params.set('ch', activeChannels.join(','));
      params.set('layout', String(currentLayout));
      params.set('slot', String(activeSlotIndex));
      const chatTarget = activeChatSlug || slots[activeSlotIndex]?.slug || '';
      if (chatTarget) params.set('chat', chatTarget);
      return `#live?${params.toString()}`;
    }
  }
  return `#${r}`;
}

function saveLiveSessionState() {
  if (isRestoringSession) return;
  const channels = slots.map(s => s.slug || '');
  const payload = {
    room: currentRoom || 'home',
    layout: currentLayout,
    activeSlot: activeSlotIndex,
    activeChat: activeChatSlug || slots[activeSlotIndex]?.slug || '',
    theater: Boolean(theaterMode),
    chatVisible: Boolean(chatVisible),
    channels,
    qualities: slots.map(s => s.manualQuality || 'max'),
    overlayChats: slots.map((_, i) => Boolean(document.getElementById(`slotOverlayChat_${i}`)?.classList.contains('open'))),
    savedAt: Date.now()
  };
  try {
    localStorage.setItem(LS_KEYS.SESSION, JSON.stringify(payload));
  } catch (_) {}
  try {
    history.replaceState({ room: currentRoom }, '', buildSessionHash(currentRoom));
  } catch (_) {}
}

function restoreLiveSessionState() {
  const rawHash = window.location.hash || '';
  const hashBase = rawHash.replace(/^#/, '').split('?')[0];
  const hashQuery = rawHash.includes('?') ? rawHash.split('?')[1] : '';

  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(LS_KEYS.SESSION) || 'null');
  } catch (_) {}

  let targetRoom = 'home';
  let channels = ['', '', '', ''];
  let layout = 1;
  let activeSlot = 0;
  let activeChat = '';
  let qualities = ['max', 'max', 'max', 'max'];
  let overlayChats = [false, false, false, false];
  let restoreTheater = false;
  let restoreChatVisible = true;

  if (hashBase === 'live') {
    targetRoom = 'live';
    if (hashQuery) {
      const p = new URLSearchParams(hashQuery);
      const chParam = p.get('ch');
      if (chParam) {
        const parsed = chParam.split(',').slice(0, 4).map(extractSlug);
        while (parsed.length < 4) parsed.push('');
        channels = parsed;
      }
      const lParam = p.get('layout');
      if (lParam) layout = lParam === 'spotlight' ? 'spotlight' : (parseInt(lParam, 10) || 1);
      const sParam = parseInt(p.get('slot'), 10);
      if (!Number.isNaN(sParam) && sParam >= 0 && sParam < 4) activeSlot = sParam;
      activeChat = extractSlug(p.get('chat') || '');
    }
    if (saved && Array.isArray(saved.channels)) {
      if (!channels.some(Boolean) && saved.channels.some(Boolean)) {
        channels = saved.channels.slice(0, 4);
        layout = saved.layout || layout;
        activeSlot = typeof saved.activeSlot === 'number' ? saved.activeSlot : activeSlot;
        activeChat = saved.activeChat || activeChat;
      }
      if (Array.isArray(saved.qualities)) qualities = saved.qualities.slice(0, 4);
      if (Array.isArray(saved.overlayChats)) overlayChats = saved.overlayChats.slice(0, 4);
      restoreTheater = Boolean(saved.theater);
      if (typeof saved.chatVisible === 'boolean') restoreChatVisible = saved.chatVisible;
    }
  } else if (hashBase && document.getElementById(`room-${hashBase}`)) {
    targetRoom = hashBase;
  } else if (saved && saved.room && document.getElementById(`room-${saved.room}`)) {
    targetRoom = saved.room;
    if (targetRoom === 'live' && Array.isArray(saved.channels)) {
      channels = saved.channels.slice(0, 4);
      layout = saved.layout || 1;
      activeSlot = typeof saved.activeSlot === 'number' ? saved.activeSlot : 0;
      activeChat = saved.activeChat || '';
      if (Array.isArray(saved.qualities)) qualities = saved.qualities.slice(0, 4);
      if (Array.isArray(saved.overlayChats)) overlayChats = saved.overlayChats.slice(0, 4);
      restoreTheater = Boolean(saved.theater);
      if (typeof saved.chatVisible === 'boolean') restoreChatVisible = saved.chatVisible;
    }
  }

  isRestoringSession = true;
  try {
    if (targetRoom !== 'home') {
      roomHistoryStack = ['home', targetRoom];
    } else {
      roomHistoryStack = ['home'];
    }
    switchRoom(targetRoom, true);

    if (targetRoom === 'live') {
      setLayout(layout);

      if (restoreTheater !== theaterMode) toggleTheater();
      if (restoreChatVisible !== chatVisible) toggleChat();

      channels.forEach((slug, idx) => {
        if (slug) {
          slots[idx].manualQuality = qualities[idx] || 'max';
          loadChannelIntoSlot(idx, slug);
          if (overlayChats[idx]) {
            const panel = document.getElementById(`slotOverlayChat_${idx}`);
            const btn = document.getElementById(`slotOverlayChatBtn_${idx}`);
            if (panel && !panel.classList.contains('open')) {
              panel.classList.add('open');
              if (btn) btn.classList.add('fs-active');
              connectSlotFloatingChat(idx);
            }
          }
        }
      });

      if (activeSlot >= 0 && activeSlot < 4) {
        setActiveSlot(activeSlot);
      }
      if (activeChat) {
        activateChatTab(activeChat);
      } else if (slots[activeSlotIndex]?.slug) {
        activateChatTab(slots[activeSlotIndex].slug);
      }
      updateNowPlayingBar();
      updateDockLiveDot();
    }
  } finally {
    isRestoringSession = false;
  }
  saveLiveSessionState();
}

function switchRoom(room, fromPopState = false) {
  if (!room) room = 'home';
  const prevRoom = currentRoom;
  currentRoom = room;

  if (!fromPopState && prevRoom !== room) {
    roomHistoryStack.push(room);
    if (roomHistoryStack.length > 20) roomHistoryStack.shift();
    try {
      history.pushState({ room }, '', buildSessionHash(room));
    } catch (_) {}
  }

  document.querySelectorAll('.room-view').forEach(sec => sec.classList.remove('active'));
  const target = document.getElementById(`room-${room}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.top-room-btn').forEach(b => b.classList.toggle('active', b.dataset.room === room));
  document.querySelectorAll('.dock-btn').forEach(b => b.classList.toggle('active', b.dataset.room === room));

  updateBackButtonVisibility();

  const mini = document.getElementById('miniNowPlaying');
  const activeSlug = slots[activeSlotIndex]?.slug;
  if (room !== 'live' && activeSlug) {
    document.getElementById('miniNowPlayingText').textContent = `🔴 @${activeSlug}`;
    mini.classList.add('show');
  } else {
    mini.classList.remove('show');
  }

  if (room === 'clips') renderClips();
  if (room === 'settings') renderStatsUI();
  saveLiveSessionState();
}

function goBackRoom() {
  // First exit fullscreen if active
  const fsBox = document.querySelector('.slot-box.pseudo-fullscreen') || document.fullscreenElement;
  if (fsBox) {
    exitAllFullscreen();
    return;
  }
  // Next close any open modal
  const openModal = document.querySelector('.modal.open');
  if (openModal) {
    openModal.classList.remove('open');
    return;
  }
  // Navigate to previous room or home
  if (roomHistoryStack.length > 1) {
    roomHistoryStack.pop();
    const targetRoom = roomHistoryStack[roomHistoryStack.length - 1] || 'home';
    switchRoom(targetRoom, true);
  } else if (currentRoom !== 'home') {
    roomHistoryStack = ['home'];
    switchRoom('home', true);
  }
}

window.addEventListener('popstate', e => {
  const fsBox = document.querySelector('.slot-box.pseudo-fullscreen') || document.fullscreenElement;
  if (fsBox) {
    exitAllFullscreen();
    return;
  }
  const openModal = document.querySelector('.modal.open');
  if (openModal) {
    openModal.classList.remove('open');
    return;
  }
  const targetRoom = e.state?.room || (location.hash ? location.hash.replace('#', '').split('?')[0] : 'home');
  if (document.getElementById(`room-${targetRoom}`)) {
    switchRoom(targetRoom, true);
  } else {
    switchRoom('home', true);
  }
});

function openSettingsSection(pane) {
  switchRoom('settings');
  document.querySelectorAll('.s-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.spane === pane));
  document.querySelectorAll('.settings-pane').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`spane-${pane}`);
  if (target) target.classList.add('active');
}

function toggleLiveExtraTools() {
  const extra = document.getElementById('liveExtraTools');
  const btn = document.getElementById('moreLiveToolsBtn');
  const isOpen = extra.classList.toggle('open');
  btn.classList.toggle('active', isOpen);
}

// ============================================================================
// 5. KICK API & HOME DISCOVERY (OFFICIAL PUBLIC API V1 + DIRECT V2 MERGE)
// ============================================================================
let trendingLiveSlugs = [];

function normalizeMergedChannelData(slug, v1Ch, v2Data) {
  const prev = channelMetaCache[slug] || {};
  const v1Stream = v1Ch?.stream || null;
  const v2Live = v2Data?.livestream || null;

  const isLive = Boolean(
    v1Stream ? v1Stream.is_live : (v2Live ? v2Live.is_live : prev.livestream?.is_live)
  );
  const playbackUrl =
    v1Stream?.url ||
    v2Data?.playback_url ||
    v2Live?.playback_url ||
    prev.playback_url ||
    '';

  const viewerCount =
    v1Stream?.viewer_count ??
    v2Live?.viewer_count ??
    prev.livestream?.viewer_count ??
    0;

  const sessionTitle =
    v1Ch?.stream_title ||
    v2Live?.session_title ||
    prev.livestream?.session_title ||
    '';

  const startTime =
    v1Stream?.start_time ||
    v2Live?.created_at ||
    v2Live?.start_time ||
    prev.livestream?.created_at ||
    '';

  const thumbUrl =
    v1Stream?.thumbnail ||
    v2Live?.thumbnail?.url ||
    v1Ch?.banner_picture ||
    v2Data?.banner_image?.url ||
    prev.livestream?.thumbnail?.url ||
    '';

  const catName =
    v1Ch?.category?.name ||
    v2Live?.categories?.[0]?.name ||
    prev.livestream?.categories?.[0]?.name ||
    'Live';

  const broadcasterUserId =
    v1Ch?.broadcaster_user_id ||
    v2Data?.user_id ||
    v2Data?.user?.id ||
    prev.broadcaster_user_id ||
    null;

  const profilePic =
    v2Data?.user?.profile_pic ||
    prev.user?.profile_pic ||
    v1Ch?.banner_picture ||
    'https://kick.com/img/default-profile-pictures/default2.jpeg';

  const merged = {
    id: v2Data?.id || prev.id || broadcasterUserId || null,
    broadcaster_user_id: broadcasterUserId,
    slug,
    playback_url: playbackUrl,
    chatroom: v2Data?.chatroom || prev.chatroom || null,
    banner_image: { url: v1Ch?.banner_picture || v2Data?.banner_image?.url || prev.banner_image?.url || '' },
    user: {
      id: broadcasterUserId,
      username: slug,
      profile_pic: profilePic
    },
    livestream: isLive ? {
      is_live: true,
      session_title: sessionTitle,
      viewer_count: viewerCount,
      created_at: startTime,
      start_time: startTime,
      playback_url: playbackUrl,
      thumbnail: { url: thumbUrl },
      categories: [{ name: catName }]
    } : null
  };

  channelMetaCache[slug] = merged;
  return merged;
}

async function fetchKickV1Channel(slug) {
  const headers = { Accept: 'application/json' };
  if (typeof kickAuth !== 'undefined' && kickAuth?.access_token) {
    headers.Authorization = `Bearer ${kickAuth.access_token}`;
  }
  const res = await fetch(`${WORKER_PROXY}/kick/channel?slug=${encodeURIComponent(slug)}`, { headers });
  if (!res.ok) return null;
  const json = await res.json();
  const list = Array.isArray(json?.data) ? json.data : (json?.data ? [json.data] : []);
  return list[0] || null;
}

async function fetchKickV2ChannelDirectOrProxy(slug) {
  const targetUrl = `https://kick.com/api/v2/channels/${encodeURIComponent(slug)}`;
  // 1) Try direct browser fetch first (uses user's residential IP, bypasses datacenter WAF!)
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 4500);
    const directRes = await fetch(targetUrl, {
      headers: { Accept: 'application/json' },
      signal: ctrl.signal
    });
    clearTimeout(tid);
    if (directRes.ok) {
      return await directRes.json();
    }
  } catch (_) {}

  // 2) Fallback via Cloudflare Worker CORS Proxy
  try {
    const proxyRes = await fetch(proxiedUrl(targetUrl), {
      headers: { Accept: 'application/json' }
    });
    if (proxyRes.ok) {
      return await proxyRes.json();
    }
  } catch (_) {}

  return null;
}

async function fetchKickChannel(slug) {
  const cleanSlug = extractSlug(slug);
  if (!cleanSlug) throw new Error('Invalid channel slug');

  const [v1Res, v2Res] = await Promise.allSettled([
    fetchKickV1Channel(cleanSlug),
    fetchKickV2ChannelDirectOrProxy(cleanSlug)
  ]);

  const v1Ch = v1Res.status === 'fulfilled' ? v1Res.value : null;
  const v2Data = v2Res.status === 'fulfilled' ? v2Res.value : null;

  if (!v1Ch && !v2Data) {
    if (channelMetaCache[cleanSlug]) return channelMetaCache[cleanSlug];
    throw new Error('Channel metadata unavailable');
  }

  return normalizeMergedChannelData(cleanSlug, v1Ch, v2Data);
}

async function fetchBatchKickV1Channels(slugs) {
  if (!slugs.length) return;
  try {
    const headers = { Accept: 'application/json' };
    if (typeof kickAuth !== 'undefined' && kickAuth?.access_token) {
      headers.Authorization = `Bearer ${kickAuth.access_token}`;
    }
    const qs = slugs.map(s => `slug=${encodeURIComponent(s)}`).join('&');
    const res = await fetch(`${WORKER_PROXY}/kick/channel?${qs}`, { headers });
    if (!res.ok) return;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    list.forEach(ch => {
      const s = extractSlug(ch?.slug);
      if (s) normalizeMergedChannelData(s, ch, null);
    });
  } catch (_) {}
}

async function fetchTrendingKickLivestreams() {
  try {
    const headers = { Accept: 'application/json' };
    if (typeof kickAuth !== 'undefined' && kickAuth?.access_token) {
      headers.Authorization = `Bearer ${kickAuth.access_token}`;
    }
    const res = await fetch(`${WORKER_PROXY}/kick/livestreams?limit=16&sort=viewer_count`, { headers });
    if (!res.ok) return;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    const found = [];
    list.forEach(item => {
      const s = extractSlug(item?.slug);
      if (!s) return;
      found.push(s);
      normalizeMergedChannelData(s, {
        broadcaster_user_id: item.broadcaster_user_id,
        slug: s,
        stream_title: item.stream_title,
        category: item.category,
        stream: {
          is_live: true,
          viewer_count: item.viewer_count,
          thumbnail: item.thumbnail,
          start_time: item.started_at || item.start_time,
          url: item.playback_url || ''
        }
      }, null);
    });
    if (found.length) trendingLiveSlugs = found;
  } catch (_) {}
}

async function refreshAllStatuses(manual = false) {
  const allSlugs = Array.from(new Set([...favorites, ...FEATURED_STREAMERS.map(f => f.slug)]));

  // Batch fetch official v1 status + trending streams + individual v2 metadata
  await Promise.allSettled([
    fetchBatchKickV1Channels(allSlugs),
    fetchTrendingKickLivestreams(),
    ...allSlugs.map(slug => fetchKickChannel(slug))
  ]);

  slots.forEach((slot, idx) => {
    if (slot.slug && channelMetaCache[slot.slug]?.livestream) {
      const lv = channelMetaCache[slot.slug].livestream;
      slot.isLive = Boolean(lv.is_live);
      slot.viewers = lv.viewer_count || slot.viewers;
      const rawStart = lv.created_at || lv.start_time;
      if (rawStart) {
        const parsed = Date.parse(rawStart.includes('T') ? rawStart : rawStart.replace(' ', 'T') + 'Z');
        if (!Number.isNaN(parsed)) slot.startedAt = parsed;
      }
      updateSlotLiveStatsUI(idx);
    }
  });

  renderHomeLiveCards();
  renderDiscoveryCards();
  renderFeaturedCreators();
  renderFavoritesRoom();

  const now = new Date();
  document.getElementById('lastCheckTime').textContent =
    `آخر تحديث: ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  if (manual) showToast('✅ تم تحديث حالة البثوث');
}

function renderHomeLiveCards() {
  const grid = document.getElementById('homeLiveCards');
  const liveSlugs = Array.from(new Set([...favorites, ...FEATURED_STREAMERS.map(f => f.slug), ...trendingLiveSlugs]))
    .filter(s => channelMetaCache[s]?.livestream?.is_live);

  document.getElementById('homeLiveCountBadge').textContent = `(${liveSlugs.length})`;

  if (!liveSlugs.length) {
    grid.innerHTML = `<div style="color:var(--muted);font-size:13px;padding:12px;">لا توجد قنوات مفضلة تبث الآن — جرّب البحث عن أي قناة بالأعلى!</div>`;
    return;
  }

  grid.innerHTML = liveSlugs.map(slug => {
    const d = channelMetaCache[slug];
    const live = d.livestream;
    const av = d.user?.profile_pic || 'https://kick.com/img/default-profile-pictures/default2.jpeg';
    const thumb = live.thumbnail?.url || d.banner_image?.url || av;
    return `
      <div class="kick-card" onclick="playChannelInActiveSlot('${slug}')">
        <div class="kick-card-thumb">
          <img src="${thumb}" alt="${slug}" loading="lazy">
          <span class="kc-badge-live">● مباشر</span>
          <span class="kc-badge-viewers">👁️ ${formatNum(live.viewer_count)}</span>
        </div>
        <div class="kick-card-body">
          <img class="kick-card-av" src="${av}" alt="${slug}">
          <div class="kick-card-meta">
            <div class="kc-title">${live.session_title || slug}</div>
            <div class="kc-sub">@${slug} • ${live.categories?.[0]?.name || 'Live'}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function selectDiscoveryCategory(cat, btn) {
  currentDiscoveryCat = cat;
  document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderDiscoveryCards();
}

function loadDiscoveryStreams(manual = false) {
  refreshAllStatuses(manual);
}

function renderDiscoveryCards() {
  const grid = document.getElementById('discoveryLiveCards');
  const list = FEATURED_STREAMERS.filter(item =>
    currentDiscoveryCat === 'all' || item.cat === currentDiscoveryCat
  );

  grid.innerHTML = list.map(item => {
    const slug = item.slug;
    const d = channelMetaCache[slug];
    const live = d?.livestream;
    const isLive = Boolean(live && live.is_live);
    const av = d?.user?.profile_pic || 'https://kick.com/img/default-profile-pictures/default2.jpeg';
    const thumb = live?.thumbnail?.url || d?.banner_image?.url || av;

    return `
      <div class="kick-card" onclick="playChannelInActiveSlot('${slug}')">
        <div class="kick-card-thumb">
          <img src="${thumb}" alt="${slug}" loading="lazy">
          ${isLive
            ? `<span class="kc-badge-live">● مباشر</span><span class="kc-badge-viewers">👁️ ${formatNum(live.viewer_count)}</span>`
            : `<span class="kc-badge-viewers">أوفلاين</span>`
          }
        </div>
        <div class="kick-card-body">
          <img class="kick-card-av" src="${av}" alt="${slug}">
          <div class="kick-card-meta">
            <div class="kc-title">${isLive ? (live.session_title || slug) : `@${slug}`}</div>
            <div class="kc-sub">@${slug} • ${item.cat.toUpperCase()}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderFeaturedCreators() {
  const box = document.getElementById('topList');
  box.innerHTML = FEATURED_STREAMERS.map(({ slug }) => {
    const d = channelMetaCache[slug];
    const isLive = Boolean(d?.livestream?.is_live);
    const av = d?.user?.profile_pic || 'https://kick.com/img/default-profile-pictures/default2.jpeg';
    const isFav = favorites.includes(slug);

    return `
      <div class="streamer-tile">
        <div class="st-left" onclick="playChannelInActiveSlot('${slug}')">
          <img class="st-av" src="${av}" alt="${slug}">
          <div class="st-info">
            <div class="st-name">@${slug} ${isLive ? '<span class="live-pill-mini">LIVE</span>' : ''}</div>
            <div class="st-status">${isLive ? `👁️ ${formatNum(d.livestream.viewer_count)}` : 'غير متصل'}</div>
          </div>
        </div>
        <button class="btn ghost xs" onclick="toggleFavorite('${slug}')">${isFav ? '❤️' : '🤍'}</button>
      </div>
    `;
  }).join('');
}

// ============================================================================
// 6. MULTI-VIEW VIDEO ENGINE (1, 2, SPOTLIGHT, 4 SCREENS + QUALITY + FULLSCREEN)
// ============================================================================
function revealSlotHud(idx) {
  const box = document.getElementById(`slotBox_${idx}`);
  if (!box) return;
  box.classList.add('hud-visible');
  if (slots[idx].hudTimer) clearTimeout(slots[idx].hudTimer);
  slots[idx].hudTimer = setTimeout(() => {
    box.classList.remove('hud-visible');
  }, 5000);
}

function formatUptimeHMS(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatOffsetLabel(offsetSec) {
  const abs = Math.max(0, Math.round(Math.abs(offsetSec || 0)));
  if (abs <= 2) return 'مباشر';
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `-${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function triggerDoubleTapFeedback(idx, side, label) {
  const badge = document.getElementById(`slotDblBadge_${idx}`);
  if (!badge) return;
  badge.className = `slot-dbltap-badge ${side} show`;
  badge.textContent = label;
  clearTimeout(badge._t);
  badge._t = setTimeout(() => badge.classList.remove('show'), 650);
}

const KICK_PUSHER_WS = 'wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0-rc2&flash=false';
const KNOWN_BOTS = new Set(['botrix', 'kickbot', 'streamelements', 'nightbot', 'moobot', 'fossabot']);

function setSlotWsStatus(idx, isLive) {
  const dot = document.getElementById(`slotWsDot_${idx}`);
  if (dot) dot.classList.toggle('live', Boolean(isLive));
}

function disconnectSlotFloatingChat(idx) {
  const slot = slots[idx];
  if (!slot) return;
  setSlotWsStatus(idx, false);
  if (slot.chatPollTimer) {
    clearInterval(slot.chatPollTimer);
    slot.chatPollTimer = null;
  }
  if (slot.chatPingTimer) {
    clearInterval(slot.chatPingTimer);
    slot.chatPingTimer = null;
  }
  if (slot.chatReconnectTimer) {
    clearTimeout(slot.chatReconnectTimer);
    slot.chatReconnectTimer = null;
  }
  if (slot.chatWs) {
    try {
      slot.chatWs.onclose = null;
      slot.chatWs.onerror = null;
      slot.chatWs.close();
    } catch (_) {}
    slot.chatWs = null;
  }
  slot.chatQueue = [];
  slot.chatRafPending = false;
}

function escapeHtmlSafe(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatKickEmotesText(rawContent) {
  return escapeHtmlSafe(rawContent).replace(
    /\[emote:(\d+):([^\]]+)\]/g,
    '<img src="https://files.kick.com/emotes/$1/fullsize" alt="$2" style="height:1.25em;vertical-align:middle;margin:0 2px;" onerror="this.replaceWith(this.alt)">'
  );
}

function formatKickSenderBadges(identity) {
  const badges = identity?.badges;
  if (!Array.isArray(badges) || !badges.length) return '';
  let out = '';
  for (let i = 0; i < badges.length; i++) {
    const t = String(badges[i]?.type || '').toLowerCase();
    if (t === 'broadcaster') out += '<span class="float-msg-badge">👑</span>';
    else if (t === 'moderator') out += '<span class="float-msg-badge">⚔️</span>';
    else if (t === 'vip') out += '<span class="float-msg-badge">💎</span>';
    else if (t === 'verified') out += '<span class="float-msg-badge">✓</span>';
    else if (t === 'subscriber' || t === 'founder') out += '<span class="float-msg-badge">★</span>';
  }
  return out;
}

function flushFloatingChatQueue(idx) {
  const slot = slots[idx];
  if (!slot) return;
  slot.chatRafPending = false;

  const feed = document.getElementById(`slotFloatingFeed_${idx}`);
  const queue = slot.chatQueue;
  if (!feed || !queue || !queue.length) return;

  // During massive spam raids, keep the latest 25 messages per frame for locked 60fps smoothness
  const batch = queue.length > 25 ? queue.slice(-25) : queue.slice();
  slot.chatQueue = [];

  const frag = document.createDocumentFragment();
  for (let i = 0; i < batch.length; i++) {
    const item = batch[i];
    const line = document.createElement('div');
    line.className = 'float-msg-line';
    if (item.id) line.dataset.msgId = String(item.id);
    const color = item.color || '#53fc18';
    line.innerHTML = `${item.badgeHtml}<span class="float-msg-user" style="color:${escapeHtmlSafe(color)}">${escapeHtmlSafe(item.user)}:</span><span>${formatKickEmotesText(item.content)}</span>`;
    frag.appendChild(line);
  }
  feed.appendChild(frag);

  // Keep latest 13 lines visible so fast spam flows smoothly without DOM bloat
  const excess = feed.children.length - 13;
  for (let i = 0; i < excess; i++) {
    if (feed.firstChild) feed.removeChild(feed.firstChild);
  }
}

function appendFloatingChatMessage(idx, senderName, senderIdentity, content, msgId = null) {
  const slot = slots[idx];
  if (!slot || !content) return;

  if (!slot.chatSeenIds) slot.chatSeenIds = new Set();
  const dedupeKey = msgId ? String(msgId) : `${senderName}:${content}:${Math.floor(Date.now() / 1500)}`;
  if (slot.chatSeenIds.has(dedupeKey)) return;
  slot.chatSeenIds.add(dedupeKey);
  if (slot.chatSeenIds.size > 600) {
    const firstKey = slot.chatSeenIds.values().next().value;
    slot.chatSeenIds.delete(firstKey);
  }

  const cleanUser = String(senderName || 'user').trim();
  if (slot.hideBots && KNOWN_BOTS.has(cleanUser.toLowerCase())) return;

  if (!slot.chatQueue) slot.chatQueue = [];
  slot.chatQueue.push({
    id: msgId,
    user: cleanUser,
    color: senderIdentity?.color || '#53fc18',
    badgeHtml: formatKickSenderBadges(senderIdentity),
    content
  });

  if (!slot.chatRafPending) {
    slot.chatRafPending = true;
    requestAnimationFrame(() => flushFloatingChatQueue(idx));
  }
}

async function fetchKickMessagesResilient(channelId) {
  if (!channelId) return [];
  // 1) Try direct browser fetch first (residential IP bypasses Kick WAF)
  try {
    const directRes = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(channelId)}/messages`, {
      headers: { Accept: 'application/json' }
    });
    if (directRes.ok) {
      const json = await directRes.json();
      return json?.data?.messages || json?.messages || (Array.isArray(json?.data) ? json.data : []);
    }
  } catch (_) {}

  // 2) Fallback via Worker /kick/messages
  try {
    const res = await fetch(`${WORKER_PROXY}/kick/messages?channel_id=${encodeURIComponent(channelId)}&_t=${Date.now()}`);
    if (res.ok) {
      const json = await res.json();
      return json?.data?.messages || json?.messages || (Array.isArray(json?.data) ? json.data : []);
    }
  } catch (_) {}

  return [];
}

async function pollFloatingChatOnce(idx, initialLimit = 35) {
  const slot = slots[idx];
  const panel = document.getElementById(`slotOverlayChat_${idx}`);
  if (!slot || !slot.channelId || !panel || !panel.classList.contains('open')) return;
  if (slot.chatWs && slot.chatWs.readyState === WebSocket.OPEN && initialLimit > 12) return;

  try {
    const rawList = await fetchKickMessagesResilient(slot.channelId);
    const chronological = rawList.slice().reverse().slice(-initialLimit);
    chronological.forEach(m => {
      appendFloatingChatMessage(
        idx,
        m?.sender?.username,
        m?.sender?.identity,
        m?.content,
        m?.id
      );
    });
  } catch (_) {}
}

function startPusherSocketForSlot(idx, chatroomId, attempt = 0) {
  const slot = slots[idx];
  const panel = document.getElementById(`slotOverlayChat_${idx}`);
  if (!slot || !chatroomId || !panel || !panel.classList.contains('open')) return;

  if (slot.chatWs) {
    try {
      slot.chatWs.onclose = null;
      slot.chatWs.close();
    } catch (_) {}
  }

  const subscribeAll = ws => {
    if (ws.readyState !== WebSocket.OPEN) return;
    [`chatrooms.${chatroomId}.v2`, `chatrooms.${chatroomId}`].forEach(ch => {
      ws.send(JSON.stringify({
        event: 'pusher:subscribe',
        data: { auth: '', channel: ch }
      }));
    });
  };

  try {
    const ws = new WebSocket(KICK_PUSHER_WS);
    slot.chatWs = ws;

    ws.onopen = () => {
      setSlotWsStatus(idx, true);
      subscribeAll(ws);
      if (slot.chatPingTimer) clearInterval(slot.chatPingTimer);
      slot.chatPingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ event: 'pusher:ping', data: {} }));
        }
      }, 20000);
    };

    ws.onmessage = ev => {
      try {
        const pkt = JSON.parse(ev.data);
        if (pkt.event === 'pusher:connection_established') {
          setSlotWsStatus(idx, true);
          subscribeAll(ws);
          return;
        }
        if (pkt.event === 'pusher:ping') {
          ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
          return;
        }
        if (pkt.event && pkt.event.includes('ChatMessageEvent')) {
          const payload = typeof pkt.data === 'string' ? JSON.parse(pkt.data) : pkt.data;
          appendFloatingChatMessage(
            idx,
            payload?.sender?.username,
            payload?.sender?.identity,
            payload?.content,
            payload?.id
          );
        } else if (pkt.event && pkt.event.includes('MessageDeletedEvent')) {
          const payload = typeof pkt.data === 'string' ? JSON.parse(pkt.data) : pkt.data;
          const delId = payload?.message?.id;
          if (delId) {
            const feed = document.getElementById(`slotFloatingFeed_${idx}`);
            const target = feed?.querySelector(`[data-msg-id="${delId}"]`);
            if (target) target.remove();
          }
        }
      } catch (_) {}
    };

    ws.onclose = () => {
      setSlotWsStatus(idx, false);
      if (slot.chatPingTimer) {
        clearInterval(slot.chatPingTimer);
        slot.chatPingTimer = null;
      }
      if (panel.classList.contains('open') && slot.chatroomId === chatroomId) {
        const delay = Math.min(3000, 350 * Math.pow(1.6, attempt));
        slot.chatReconnectTimer = setTimeout(() => {
          startPusherSocketForSlot(idx, chatroomId, attempt + 1);
        }, delay);
      }
    };

    ws.onerror = () => {
      try { ws.close(); } catch (_) {}
    };
  } catch (_) {
    setSlotWsStatus(idx, false);
  }
}

async function connectSlotFloatingChat(idx) {
  const slot = slots[idx];
  const feed = document.getElementById(`slotFloatingFeed_${idx}`);
  const offFrame = document.getElementById(`slotOfficialFrame_${idx}`);
  if (!slot || !slot.slug || !feed) return;

  disconnectSlotFloatingChat(idx);
  slot.chatSeenIds = new Set();
  slot.chatQueue = [];
  feed.innerHTML = '';

  if (offFrame) {
    offFrame.src = `https://kick.com/popout/${encodeURIComponent(slot.slug)}/chat`;
  }

  let meta = channelMetaCache[slot.slug];
  if (!meta) {
    try { meta = await fetchKickChannel(slot.slug); } catch (_) {}
  }
  const channelId = meta?.id || slot.channelId;
  const chatroomId = meta?.chatroom?.id || slot.chatroomId;
  slot.channelId = channelId;
  slot.chatroomId = chatroomId;

  // 1) Instant backfill + 650ms fallback poller ONLY when WebSocket is disconnected
  if (channelId) {
    pollFloatingChatOnce(idx, 12);
    slot.chatPollTimer = setInterval(() => {
      pollFloatingChatOnce(idx, 45);
    }, 650);
  }

  // 2) Primary 0ms Real-Time Pusher WebSocket (handles heavy spam at 60fps)
  if (chatroomId) {
    startPusherSocketForSlot(idx, chatroomId, 0);
  }
}

function toggleSlotOverlayChat(idx) {
  const panel = document.getElementById(`slotOverlayChat_${idx}`);
  const btn = document.getElementById(`slotOverlayChatBtn_${idx}`);
  if (!panel) return;
  const isOpen = panel.classList.toggle('open');
  if (btn) btn.classList.toggle('fs-active', isOpen);
  if (isOpen && slots[idx].slug) {
    connectSlotFloatingChat(idx);
  } else {
    disconnectSlotFloatingChat(idx);
    const offFrame = document.getElementById(`slotOfficialFrame_${idx}`);
    if (offFrame) offFrame.src = 'about:blank';
  }
  revealSlotHud(idx);
  saveLiveSessionState();
}

function toggleFloatingChatMode(idx) {
  const slot = slots[idx];
  const panel = document.getElementById(`slotOverlayChat_${idx}`);
  const modeBtn = document.getElementById(`slotChatModeBtn_${idx}`);
  const offFrame = document.getElementById(`slotOfficialFrame_${idx}`);
  if (!slot || !panel) return;

  const isOfficial = panel.classList.toggle('official-mode');
  slot.chatOverlayMode = isOfficial ? 'official' : 'realtime';
  if (modeBtn) {
    modeBtn.classList.toggle('active', isOfficial);
    modeBtn.textContent = isOfficial ? '⚡ شفاف' : '🟢 Kick الرسمي';
  }
  if (isOfficial && offFrame && slot.slug && (!offFrame.src || offFrame.src === 'about:blank')) {
    offFrame.src = `https://kick.com/popout/${encodeURIComponent(slot.slug)}/chat`;
  }
  revealSlotHud(idx);
}

function adjustFloatingChatFont(idx, delta) {
  const slot = slots[idx];
  const panel = document.getElementById(`slotOverlayChat_${idx}`);
  if (!slot || !panel) return;
  slot.chatFontSize = Math.max(11, Math.min(20, (slot.chatFontSize || 13.5) + delta));
  panel.style.fontSize = `${slot.chatFontSize}px`;
  revealSlotHud(idx);
}

function toggleFloatingChatSide(idx) {
  const panel = document.getElementById(`slotOverlayChat_${idx}`);
  if (panel) panel.classList.toggle('chat-left');
  revealSlotHud(idx);
}

function toggleFloatingChatBots(idx) {
  const slot = slots[idx];
  const btn = document.getElementById(`slotBotFilterBtn_${idx}`);
  if (!slot) return;
  slot.hideBots = !slot.hideBots;
  if (btn) btn.classList.toggle('active', slot.hideBots);
  revealSlotHud(idx);
}

function toggleSlotVolumePopover(idx) {
  const wrap = document.getElementById(`slotVolWrap_${idx}`);
  if (wrap) wrap.classList.toggle('open');
  revealSlotHud(idx);
}

function setSlotVolume(idx, val) {
  const vid = document.getElementById(`slotVideo_${idx}`);
  const pctEl = document.getElementById(`slotVolPct_${idx}`);
  const muteBtn = document.getElementById(`slotMuteBtn_${idx}`);
  const topMuteBtn = document.getElementById(`slotTopMuteBtn_${idx}`);
  const num = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
  if (vid) {
    vid.volume = num / 100;
    vid.muted = num === 0;
  }
  if (pctEl) pctEl.textContent = `${num}%`;
  const icon = num === 0 ? '🔇' : num < 50 ? '🔉' : '🔊';
  if (muteBtn) muteBtn.textContent = icon;
  if (topMuteBtn) topMuteBtn.textContent = icon;
  revealSlotHud(idx);
}

function cycleSlotCatchupSpeed(idx) {
  const vid = document.getElementById(`slotVideo_${idx}`);
  const btn = document.getElementById(`slotSpeedBtn_${idx}`);
  if (!vid) return;
  const rates = [1, 1.25, 1.5];
  const curIdx = rates.indexOf(vid.playbackRate);
  const nextRate = rates[(curIdx + 1) % rates.length];
  vid.playbackRate = nextRate;
  if (btn) btn.textContent = `${nextRate}x`;
  revealSlotHud(idx);
  showToast(`⚡ سرعة التشغيل للشاشة ${idx + 1}: ${nextRate}x`);
}

function updateSlotLiveStatsUI(idx) {
  const slot = slots[idx];
  const vid = document.getElementById(`slotVideo_${idx}`);
  const uptimeEl = document.getElementById(`slotUptime_${idx}`);
  const badgeEl = document.getElementById(`slotLiveStatsBadge_${idx}`);
  const textEl = document.getElementById(`slotLiveStatsText_${idx}`);
  const speedBtn = document.getElementById(`slotSpeedBtn_${idx}`);
  const fillEl = document.getElementById(`kickDvrFill_${idx}`);
  const thumbEl = document.getElementById(`kickDvrThumb_${idx}`);

  if (!slot || !slot.slug) return;

  // Update uptime (HH:MM:SS)
  if (uptimeEl) {
    if (slot.startedAt > 0) {
      const elapsed = Math.floor((Date.now() - slot.startedAt) / 1000);
      uptimeEl.textContent = formatUptimeHMS(elapsed);
      uptimeEl.style.display = 'inline';
    } else {
      uptimeEl.style.display = 'none';
    }
  }

  // Calculate DVR offset from live edge
  let offsetSec = 0;
  let pct = 100;
  if (vid && vid.seekable && vid.seekable.length) {
    const start = vid.seekable.start(0);
    const end = vid.seekable.end(vid.seekable.length - 1);
    const span = Math.max(1, end - start);
    offsetSec = Math.min(0, vid.currentTime - end);
    pct = Math.max(0, Math.min(100, ((vid.currentTime - start) / span) * 100));
  }

  // Update green timeline bar when not actively dragging
  if (!slot.isDraggingDvr && fillEl && thumbEl) {
    fillEl.style.width = `${pct}%`;
    thumbEl.style.left = `${pct}%`;
  }

  const isBehindLive = offsetSec < -10;

  // Auto-reset 1.25x / 1.5x back to 1x once caught up to live edge!
  if (vid && vid.playbackRate > 1 && !isBehindLive) {
    vid.playbackRate = 1;
    if (speedBtn) speedBtn.textContent = '1x';
    showToast(`✅ الشاشة ${idx + 1} لحقت بالبث المباشر (1x)`);
  }

  if (speedBtn) {
    speedBtn.style.display = (isBehindLive || (vid && vid.playbackRate > 1)) ? 'inline-flex' : 'none';
    if (vid) speedBtn.textContent = `${vid.playbackRate}x`;
  }

  if (badgeEl && textEl) {
    if (isBehindLive) {
      badgeEl.classList.add('behind-live');
      textEl.textContent = `العودة للمباشر (${formatOffsetLabel(offsetSec)})`;
    } else {
      badgeEl.classList.remove('behind-live');
      textEl.textContent = slot.viewers > 0 ? `${formatNum(slot.viewers)} 👁️` : 'مباشر';
    }
  }
}

function initKickDvrScrubber(box, idx) {
  const wrap = box.querySelector(`#kickDvrWrap_${idx}`);
  const fill = box.querySelector(`#kickDvrFill_${idx}`);
  const thumb = box.querySelector(`#kickDvrThumb_${idx}`);
  const tip = box.querySelector(`#kickDvrTip_${idx}`);
  const vid = box.querySelector(`#slotVideo_${idx}`);
  if (!wrap || !vid) return;

  const computePctFromEvent = e => {
    const rect = wrap.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    return rect.width > 0 ? (x / rect.width) : 1;
  };

  const applyScrubRatio = (ratio, commitSeek = false) => {
    const pct = Math.max(0, Math.min(100, ratio * 100));
    fill.style.width = `${pct}%`;
    thumb.style.left = `${pct}%`;
    tip.style.left = `${pct}%`;

    if (vid.seekable && vid.seekable.length) {
      const start = vid.seekable.start(0);
      const end = vid.seekable.end(vid.seekable.length - 1);
      const targetTime = start + ratio * (end - start);
      const offsetSec = targetTime - end;
      tip.textContent = formatOffsetLabel(offsetSec);
      if (commitSeek) {
        vid.currentTime = Math.max(start, Math.min(end, targetTime));
        if (idx === activeSlotIndex) {
          const extSlider = document.getElementById('dvrRange');
          if (extSlider) extSlider.value = Math.max(-300, Math.round(offsetSec));
          const extLabel = document.getElementById('dvrOffsetLabel');
          if (extLabel) extLabel.textContent = offsetSec >= -2 ? 'مباشر (0s)' : `${Math.round(offsetSec)}s`;
        }
      }
    } else {
      tip.textContent = 'مباشر';
    }
  };

  wrap.addEventListener('pointermove', e => {
    const ratio = computePctFromEvent(e);
    if (slots[idx].isDraggingDvr) {
      revealSlotHud(idx);
      applyScrubRatio(ratio, true);
    } else if (vid.seekable && vid.seekable.length) {
      const start = vid.seekable.start(0);
      const end = vid.seekable.end(vid.seekable.length - 1);
      const offsetSec = (start + ratio * (end - start)) - end;
      tip.style.left = `${ratio * 100}%`;
      tip.textContent = formatOffsetLabel(offsetSec);
    }
  });

  wrap.addEventListener('pointerdown', e => {
    e.stopPropagation();
    slots[idx].isDraggingDvr = true;
    wrap.classList.add('dragging');
    try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
    revealSlotHud(idx);
    applyScrubRatio(computePctFromEvent(e), true);
  });

  const endDrag = e => {
    if (!slots[idx].isDraggingDvr) return;
    slots[idx].isDraggingDvr = false;
    wrap.classList.remove('dragging');
    try { wrap.releasePointerCapture(e.pointerId); } catch (_) {}
    revealSlotHud(idx);
    updateSlotLiveStatsUI(idx);
  };

  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);
}

function buildVideoGridDOM() {
  const grid = document.getElementById('videoGrid');
  grid.innerHTML = '';

  slots.forEach((slot, idx) => {
    const box = document.createElement('div');
    box.className = `slot-box ${idx === activeSlotIndex ? 'active-slot' : ''}`;
    box.id = `slotBox_${idx}`;

    let lastTapTs = 0;
    let lastTapX = 0;

    box.addEventListener('click', e => {
      if (e.target.closest('.slot-hud-top') || e.target.closest('.slot-hud-bottom') || e.target.closest('.slot-overlay-chat')) {
        revealSlotHud(idx);
        return;
      }
      setActiveSlot(idx);
      revealSlotHud(idx);

      const now = Date.now();
      const dt = now - lastTapTs;
      if (dt > 40 && dt < 310 && Math.abs(e.clientX - lastTapX) < 60) {
        lastTapTs = 0;
        const rect = box.getBoundingClientRect();
        const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
        if (relX < 0.35) {
          nudgeSlotVideo(idx, -10);
          triggerDoubleTapFeedback(idx, 'left', '⏪ -10s');
        } else if (relX > 0.65) {
          nudgeSlotVideo(idx, 10);
          triggerDoubleTapFeedback(idx, 'right', '⏩ +10s');
        } else {
          toggleSlotFullscreen(idx);
        }
      } else {
        lastTapTs = now;
        lastTapX = e.clientX;
      }
    });

    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.slot-hud-top') || e.target.closest('.slot-hud-bottom')) {
        revealSlotHud(idx);
      }
    });

    box.innerHTML = `
      <div class="slot-hud-top" onclick="event.stopPropagation()">
        <div class="slot-tag">
          <span>شاشة ${idx + 1}</span>
          <span id="slotName_${idx}" style="color:var(--accent)">فارغة</span>
          <span class="slot-res-pill" id="slotResBadge_${idx}" style="display:none;">Auto</span>
        </div>
        <div class="slot-controls-mini">
          <select class="slot-q-select" id="slotQuality_${idx}"
            onclick="event.stopPropagation()"
            onpointerdown="event.stopPropagation()"
            ontouchstart="event.stopPropagation()"
            onchange="event.stopPropagation(); changeSlotQuality(${idx}, this.value)"
            title="تغيير دقة البث">
            <option value="max">⚡ MAX</option>
            <option value="auto">Auto</option>
          </select>
          <button class="slot-mini-btn" onclick="event.stopPropagation(); toggleSlotMute(${idx})" id="slotTopMuteBtn_${idx}" title="كتم/تشغيل الصوت">🔊</button>
          <button class="slot-mini-btn" onclick="event.stopPropagation(); toggleSlotFullscreen(${idx})" id="slotFsBtn_${idx}" title="تكبير / ملء الشاشة">⛶</button>
          <button class="slot-mini-btn" onclick="event.stopPropagation(); reloadSlot(${idx})" title="تحديث البث">🔄</button>
          <button class="slot-mini-btn" onclick="event.stopPropagation(); clearSlot(${idx})" title="إغلاق الشاشة">✕</button>
        </div>
      </div>

      <video id="slotVideo_${idx}" playsinline autoplay muted preload="auto" crossorigin="anonymous"></video>
      <iframe id="slotIframe_${idx}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen style="display:none;"></iframe>

      <div class="slot-dbltap-badge" id="slotDblBadge_${idx}">⏪ -10s</div>

      <!-- 100% Transparent Real-Time Floating Chat + Official Kick Popout Mode -->
      <div class="slot-overlay-chat" id="slotOverlayChat_${idx}">
        <div class="slot-overlay-chat-head" onclick="event.stopPropagation()">
          <span class="slot-overlay-mini-pill" title="حالة الاتصال اللحظي"><span class="slot-ws-dot" id="slotWsDot_${idx}"></span> فوري</span>
          <button class="slot-overlay-mini-pill" id="slotChatModeBtn_${idx}" onclick="toggleFloatingChatMode(${idx})" title="التبديل بين الشات الشفاف وشات Kick الرسمي">🟢 Kick الرسمي</button>
          <button class="slot-overlay-mini-pill" id="slotBotFilterBtn_${idx}" onclick="toggleFloatingChatBots(${idx})" title="فلترة البوتات">🤖</button>
          <button class="slot-overlay-mini-pill" onclick="toggleFloatingChatSide(${idx})" title="يمين / يسار">⇄</button>
          <button class="slot-overlay-mini-pill" onclick="adjustFloatingChatFont(${idx}, -1.5)" title="تصغير الخط">A-</button>
          <button class="slot-overlay-mini-pill" onclick="adjustFloatingChatFont(${idx}, 1.5)" title="تكبير الخط">A+</button>
          <button class="slot-overlay-mini-pill" onclick="toggleSlotOverlayChat(${idx})" title="إخفاء الشات">✕</button>
        </div>
        <div class="slot-floating-feed" id="slotFloatingFeed_${idx}"></div>
        <iframe class="slot-overlay-official-frame" id="slotOfficialFrame_${idx}" src="about:blank" loading="lazy"></iframe>
      </div>

      <!-- Kick-Style Interactive Bottom HUD + Green DVR Bar -->
      <div class="slot-hud-bottom" onclick="event.stopPropagation()">
        <div class="slot-hud-bottom-row">
          <div class="slot-hud-bottom-group">
            <button class="slot-mini-btn" onclick="toggleSlotPlayPause(${idx})" id="slotPlayBtn_${idx}" title="تشغيل/إيقاف">⏸️</button>
            <button class="slot-mini-btn" onclick="toggleSlotOverlayChat(${idx})" id="slotOverlayChatBtn_${idx}" title="إظهار/إخفاء الشات الشفاف">💬</button>

            <div class="slot-vol-wrap" id="slotVolWrap_${idx}">
              <button class="slot-mini-btn" onclick="toggleSlotVolumePopover(${idx})" id="slotMuteBtn_${idx}" title="التحكم بمستوى الصوت">🔊</button>
              <div class="slot-vol-popover">
                <button class="slot-mini-btn" style="height:22px;min-width:24px;padding:0 4px;" onclick="toggleSlotMute(${idx})" title="كتم سريع">🔇</button>
                <input type="range" class="slot-vol-slider" id="slotVolSlider_${idx}" min="0" max="100" value="100" oninput="setSlotVolume(${idx}, this.value)">
                <span class="slot-vol-pct" id="slotVolPct_${idx}">100%</span>
              </div>
            </div>

            <button class="slot-speed-btn" id="slotSpeedBtn_${idx}" onclick="cycleSlotCatchupSpeed(${idx})" style="display:none;" title="تسريع اللحاق بالمباشر">1x</button>
          </div>

          <div class="slot-hud-bottom-group">
            <div class="slot-live-stats">
              <span class="slot-uptime" id="slotUptime_${idx}" style="display:none;">00:00:00</span>
              <span class="slot-live-dot-badge" id="slotLiveStatsBadge_${idx}" onclick="jumpSlotToLive(${idx})" title="العودة للبث المباشر">
                <span class="dot"></span>
                <span id="slotLiveStatsText_${idx}">مباشر</span>
              </span>
            </div>
            <button class="slot-mini-btn" onclick="toggleTheater()" title="وضع المسرح">🖥️</button>
            <button class="slot-mini-btn" onclick="toggleSlotFullscreen(${idx})" id="slotFsBottomBtn_${idx}" title="ملء الشاشة">⛶</button>
          </div>
        </div>

        <div class="kick-dvr-timeline-wrap" id="kickDvrWrap_${idx}">
          <div class="kick-dvr-tooltip" id="kickDvrTip_${idx}">مباشر</div>
          <div class="kick-dvr-track">
            <div class="kick-dvr-fill" id="kickDvrFill_${idx}"></div>
            <div class="kick-dvr-thumb" id="kickDvrThumb_${idx}"></div>
          </div>
        </div>
      </div>

      <div class="slot-loading" id="slotLoading_${idx}" style="display:none;">
        <div class="spinner"></div>
        <span id="slotLoadingText_${idx}">جاري الاتصال بالبث...</span>
      </div>
      <div class="slot-empty" id="slotEmpty_${idx}">
        <div style="font-size:28px;">📺</div>
        <div>الشاشة ${idx + 1} جاهزة — اختر ستريمر أو اكتب اسمه بالأعلى</div>
      </div>
    `;
    grid.appendChild(box);
    initKickDvrScrubber(box, idx);

    const vid = box.querySelector(`#slotVideo_${idx}`);
    const playBtn = box.querySelector(`#slotPlayBtn_${idx}`);
    const loadEl = box.querySelector(`#slotLoading_${idx}`);
    vid.addEventListener('playing', () => {
      loadEl.style.display = 'none';
      if (playBtn) playBtn.textContent = '⏸️';
    });
    vid.addEventListener('canplay', () => {
      loadEl.style.display = 'none';
    });
    vid.addEventListener('pause', () => {
      if (playBtn) playBtn.textContent = '▶️';
    });
    vid.addEventListener('timeupdate', () => {
      updateSlotLiveStatsUI(idx);
    });
  });
}

setInterval(() => {
  slots.forEach((slot, idx) => {
    if (slot.slug) updateSlotLiveStatsUI(idx);
  });
}, 1000);

function setActiveSlot(idx) {
  if (activeSlotIndex === idx) return;
  activeSlotIndex = idx;
  document.querySelectorAll('.slot-box').forEach((el, i) => {
    el.classList.toggle('active-slot', i === idx);
  });
  const slug = slots[idx].slug;
  if (slug) {
    activateChatTab(slug);
    updateNowPlayingBar();
  }
  applySmartBandwidth();
  updateDvrBarVisibility();
  saveLiveSessionState();
}

function setLayout(layout) {
  currentLayout = layout;
  const grid = document.getElementById('videoGrid');
  grid.className = `video-grid layout-${layout}`;
  document.querySelectorAll('.layout-btn').forEach(b => {
    b.classList.toggle('active', String(b.dataset.layout) === String(layout));
  });

  const isMulti = layout !== 1;
  document.getElementById('autoDjWrap').style.display = isMulti ? 'inline-flex' : 'none';
  document.getElementById('syncBarToggleBtn').style.display = isMulti ? 'inline-flex' : 'none';
  applySmartBandwidth();
  saveLiveSessionState();
}

function toggleSmartBandwidth() {
  smartBandwidth = !smartBandwidth;
  prefs.smartBw = smartBandwidth;
  savePrefs();
  document.getElementById('smartBwBtn').classList.toggle('active', smartBandwidth);
  const sBtn = document.getElementById('settingsSmartBwBtn');
  if (sBtn) sBtn.classList.toggle('active', smartBandwidth);
  applySmartBandwidth();
  showToast(smartBandwidth ? '📶 تم تفعيل التوفير الذكي للباندويث' : '📶 تم إيقاف التوفير الذكي');
}

function applySmartBandwidth() {
  slots.forEach((slot, idx) => {
    if (!slot.hls || !slot.levels || !slot.levels.length) return;
    const sel = document.getElementById(`slotQuality_${idx}`);

    // Respect MAX or manual quality override chosen by user!
    const vid = document.getElementById(`slotVideo_${idx}`);
    if (slot.manualQuality === 'max') {
      const topIdx = slot.levels[0].idx;
      slot.hls.currentLevel = topIdx;
      slot.hls.nextLevel = topIdx;
      slot.hls.loadLevel = topIdx;
      if (sel) sel.value = 'max';
      if (vid) vid.classList.add('max-crisp');
      return;
    }
    if (vid) vid.classList.remove('max-crisp');

    if (slot.manualQuality !== null) {
      if (slot.manualQuality === 'auto') {
        slot.hls.currentLevel = -1;
        slot.hls.nextLevel = -1;
        if (sel) sel.value = 'auto';
      } else {
        const lvlIdx = parseInt(slot.manualQuality, 10);
        if (!Number.isNaN(lvlIdx)) {
          slot.hls.currentLevel = lvlIdx;
          slot.hls.nextLevel = lvlIdx;
          if (sel) sel.value = String(lvlIdx);
        }
      }
      return;
    }

    if (!smartBandwidth) return;

    if (idx === activeSlotIndex) {
      slot.hls.currentLevel = slot.levels[0].idx;
      slot.hls.nextLevel = slot.levels[0].idx;
      if (sel) sel.value = String(slot.levels[0].idx);
    } else if (currentLayout !== 1) {
      const lowLvl = slot.levels.find(l => (l.lvl.height || 0) <= 480) || slot.levels[slot.levels.length - 1];
      if (lowLvl) {
        slot.hls.currentLevel = lowLvl.idx;
        slot.hls.nextLevel = lowLvl.idx;
        if (sel) sel.value = String(lowLvl.idx);
      }
    }
  });
}

function destroySlotHls(idx) {
  const slot = slots[idx];
  if (slot.blackScreenWatchdog) {
    clearTimeout(slot.blackScreenWatchdog);
    slot.blackScreenWatchdog = null;
  }
  if (slot.hls) {
    try { slot.hls.destroy(); } catch (_) {}
    slot.hls = null;
  }
  slot.levels = [];
  if (slot.manualQuality !== 'max') slot.manualQuality = null;
  const badge = document.getElementById(`slotResBadge_${idx}`);
  if (badge) badge.style.display = 'none';
  const vid = document.getElementById(`slotVideo_${idx}`);
  if (vid) {
    vid.pause();
    vid.removeAttribute('src');
    vid.load();
  }
}

function clearSlot(idx) {
  exitAllFullscreen();
  destroySlotHls(idx);
  const slot = slots[idx];
  slot.slug = '';
  slot.isLive = false;
  if (slot.hudTimer) clearTimeout(slot.hudTimer);
  const slotBoxEl = document.getElementById(`slotBox_${idx}`);
  if (slotBoxEl) slotBoxEl.classList.remove('has-stream', 'hud-visible');
  document.getElementById(`slotName_${idx}`).textContent = 'فارغة';
  document.getElementById(`slotEmpty_${idx}`).style.display = 'flex';
  document.getElementById(`slotLoading_${idx}`).style.display = 'none';
  slot.startedAt = 0;
  slot.viewers = 0;
  slot.channelId = null;
  slot.chatroomId = null;
  disconnectSlotFloatingChat(idx);
  const ovChat = document.getElementById(`slotOverlayChat_${idx}`);
  if (ovChat) ovChat.classList.remove('open');
  const ovFeed = document.getElementById(`slotFloatingFeed_${idx}`);
  if (ovFeed) ovFeed.innerHTML = '';
  const ifr = document.getElementById(`slotIframe_${idx}`);
  ifr.style.display = 'none';
  ifr.src = 'about:blank';
  updateDockLiveDot();
  updateNowPlayingBar();
  saveLiveSessionState();
}

function activateSlotFallbackEmbed(idx, slug) {
  hlsDebug(`FALLBACK-EMBED @${slug} slot=${idx}`);
  destroySlotHls(idx);
  const slot = slots[idx];
  slot.mode = 'embed';
  document.getElementById(`slotLoading_${idx}`).style.display = 'none';
  document.getElementById(`slotEmpty_${idx}`).style.display = 'none';

  const vid = document.getElementById(`slotVideo_${idx}`);
  vid.style.display = 'none';

  const ifr = document.getElementById(`slotIframe_${idx}`);
  ifr.setAttribute('allow', 'autoplay *; fullscreen *; picture-in-picture *; encrypted-media *');
  ifr.setAttribute('referrerpolicy', 'no-referrer');
  ifr.src = `https://player.kick.com/${encodeURIComponent(slug)}?autoplay=true&muted=true`;
  ifr.style.display = 'block';

  const sel = document.getElementById(`slotQuality_${idx}`);
  sel.innerHTML = '<option value="auto">Official</option>';
}

function formatLevelLabel(lvl, idx, isTop = false) {
  const h = lvl?.height ? `${lvl.height}p` : `L${idx}`;
  const fps = lvl?.frameRate && lvl.frameRate >= 50 ? Math.round(lvl.frameRate) : '';
  return `${h}${fps}${isTop ? ' ★' : ''}`;
}

async function loadChannelIntoSlot(idx, rawSlug) {
  const slug = extractSlug(rawSlug);
  if (!slug) return;

  const slot = slots[idx];
  slot.slug = slug;
  destroySlotHls(idx);
  const slotBoxEl = document.getElementById(`slotBox_${idx}`);
  if (slotBoxEl) slotBoxEl.classList.add('has-stream');
  revealSlotHud(idx);

  document.getElementById(`slotName_${idx}`).textContent = `@${slug}`;
  document.getElementById(`slotEmpty_${idx}`).style.display = 'none';
  document.getElementById(`slotLoading_${idx}`).style.display = 'flex';
  document.getElementById(`slotLoadingText_${idx}`).textContent = `جاري تشغيل @${slug}...`;

  const vid = document.getElementById(`slotVideo_${idx}`);
  const ifr = document.getElementById(`slotIframe_${idx}`);
  vid.style.display = 'block';
  ifr.style.display = 'none';
  ifr.src = 'about:blank';

  addToHistory(slug);
  ensureChatTab(slug);
  if (idx === activeSlotIndex) {
    activateChatTab(slug);
  }
  saveLiveSessionState();

  if (globalStreamMode === 'embed') {
    hlsDebug(`mode=embed setting -> embed @${slug}`);
    activateSlotFallbackEmbed(idx, slug);
    fetchKickChannel(slug).then(d => {
      slot.channelId = d?.id || null;
      slot.chatroomId = d?.chatroom?.id || null;
      const ovPanel = document.getElementById(`slotOverlayChat_${idx}`);
      if (ovPanel && ovPanel.classList.contains('open')) connectSlotFloatingChat(idx);
    }).catch(() => {});
    updateNowPlayingBar();
    updateDockLiveDot();
    return;
  }

  try {
    const data = await fetchKickChannel(slug);
    const live = data.livestream;
    slot.isLive = Boolean(live && live.is_live);
    slot.title = live?.session_title || `بث ${slug}`;
    slot.viewers = live?.viewer_count || 0;
    slot.avatar = data.user?.profile_pic || '';
    slot.startedAt = 0;
    const rawStart = live?.created_at || live?.start_time;
    if (rawStart) {
      const parsedStart = Date.parse(rawStart.includes('T') ? rawStart : rawStart.replace(' ', 'T') + 'Z');
      if (!Number.isNaN(parsedStart)) slot.startedAt = parsedStart;
    }
    slot.channelId = data.id || null;
    slot.chatroomId = data.chatroom?.id || null;
    const ovPanel = document.getElementById(`slotOverlayChat_${idx}`);
    if (ovPanel && ovPanel.classList.contains('open')) {
      connectSlotFloatingChat(idx);
    }
    updateSlotLiveStatsUI(idx);

    const playbackUrl = data.playback_url || live?.playback_url;
    hlsDebug(`channel @${slug} live=${slot.isLive} pbLen=${(playbackUrl || '').length} mode=${globalStreamMode}`);
    if (!slot.isLive || !playbackUrl) {
      hlsDebug(`NO-PB live=${slot.isLive} pbLen=${(playbackUrl || '').length} -> embed @${slug}`);
      activateSlotFallbackEmbed(idx, slug);
      updateNowPlayingBar();
      updateDockLiveDot();
      return;
    }

    // HLS fix: Chrome/Android blocks unmuted autoplay, so vid.play()
    // rejects silently and the player stays black even though HLS
    // buffered fine. Start muted (autoplay-allowed), user unmutes
    // with the 🔊 button.
    vid.muted = true;
    vid.defaultMuted = true;
    if (Hls.isSupported()) {
      const hls = new Hls({
        loader: HybridCorsLoader,
        // FIX v6.6: the transmuxer Web Worker is the prime suspect.
        // On the user's phone FRAG-LOADING starts, then two cross-origin
        // "Script error." exceptions fire 1s and 3s later and the fragment
        // NEVER completes (no FRAG-LOADED, no HLS-ERR, controller stuck
        // in FRAG_LOADING for 30s). Transmux inline on the main thread
        // instead of the blob worker.
        enableWorker: false,
        lowLatencyMode: false,
        backBufferLength: 60,
        maxBufferLength: 60,
        maxMaxBufferLength: 120,
        // Worker manifests take 5-6s (measured) - Hls.js default
        // manifest/level timeout is 10s, so slow mobile connections
        // were aborted before the manifest ever parsed.
        manifestLoadingTimeOut: 30000,
        manifestLoadingMaxRetry: 3,
        manifestLoadingRetryDelay: 1000,
        levelLoadingTimeOut: 30000,
        levelLoadingMaxRetry: 4,
        fragLoadingTimeOut: 30000,
        fragLoadingMaxRetry: 4
      });
      slot.hls = hls;
      slot.mode = 'hls';
      hls.loadSource(playbackUrl);
      hls.attachMedia(vid);
      // HLS fix: if the manifest never parses (Worker / token failure),
      // don't leave a black box forever - fall back to the official player.
      let manifestParsed = false;
      const manifestTimeout = setTimeout(() => {
        if (slot.hls === hls && !manifestParsed) {
          clearWatchdog();
          hlsDebug(`TIMEOUT manifest 30s no-PARSED @${slug}`);
          showToast(`⚠️ تعذر تحميل بث HLS لـ @${slug} — جاري التحويل للمشغل الرسمي...`);
          activateSlotFallbackEmbed(idx, slug);
        }
      }, 30000);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { manifestParsed = true; clearTimeout(manifestTimeout); });

      let fragErrors = 0;
      const clearWatchdog = () => {
        if (slot.blackScreenWatchdog) {
          clearTimeout(slot.blackScreenWatchdog);
          slot.blackScreenWatchdog = null;
        }
      };

      slot.blackScreenWatchdog = setTimeout(() => {
        if (slot.hls !== hls) return;
        const noFrame = vid.videoWidth === 0;
        const nothingBuffered = vid.buffered.length === 0;
        const stuckPaused = vid.paused && vid.currentTime === 0;
        if (noFrame && (vid.readyState === 0 || nothingBuffered || stuckPaused)) {
          hlsDebug(`WATCHDOG no-frame 30s w=${vid.videoWidth} rs=${vid.readyState} buf=${vid.buffered.length} paused=${vid.paused} t=${vid.currentTime}`);
          // First: the usual cause is autoplay-block, not a bad stream.
          // Retry muted before giving up to the official embed.
          if (vid.paused) {
            vid.muted = true;
            vid.play().then(() => {
              if (vid.videoWidth > 0) { clearWatchdog(); return; }
              showToast(`⚠️ تعذر عرض فيديو HLS لـ @${slug} — جاري التحويل للمشغل الرسمي...`);
              activateSlotFallbackEmbed(idx, slug);
            }).catch(() => {
              showToast(`⚠️ تعذر عرض فيديو HLS لـ @${slug} — جاري التحويل للمشغل الرسمي...`);
              activateSlotFallbackEmbed(idx, slug);
            });
            return;
          }
          showToast(`⚠️ تعذر عرض فيديو HLS لـ @${slug} — جاري التحويل للمشغل الرسمي...`);
          activateSlotFallbackEmbed(idx, slug);
        }
      }, 30000);

      const onFrameReady = () => {
        if (vid.videoWidth > 0) {
          clearWatchdog();
          vid.removeEventListener('playing', onFrameReady);
          vid.removeEventListener('loadeddata', onFrameReady);
        }
      };
      vid.addEventListener('playing', onFrameReady);
      vid.addEventListener('loadeddata', onFrameReady);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, manifestData) => {
        hlsDebug(`PARSED levels=${(hls.levels || []).length} @${slug}`);
        document.getElementById(`slotLoading_${idx}`).style.display = 'none';
        const rawLevels = hls.levels || manifestData.levels || [];
        const sorted = rawLevels
          .map((lvl, lvlIdx) => ({ lvl, idx: lvlIdx }))
          .sort((a, b) => (b.lvl.height || 0) - (a.lvl.height || 0) || (b.lvl.bitrate || 0) - (a.lvl.bitrate || 0));
        slot.levels = sorted;

        const sel = document.getElementById(`slotQuality_${idx}`);
        sel.innerHTML = '<option value="max">⚡ MAX</option><option value="auto">Auto</option>';
        sorted.forEach((item, pos) => {
          const opt = document.createElement('option');
          opt.value = String(item.idx);
          opt.textContent = formatLevelLabel(item.lvl, item.idx, pos === 0);
          sel.appendChild(opt);
        });

        if (sorted.length > 0) {
          hls.currentLevel = -1;
          sel.value = slot.manualQuality === 'max' ? 'max' : 'auto';
          setTimeout(() => {
            if (slot.hls === hls && slot.manualQuality === 'max') {
              applySmartBandwidth();
            }
          }, 2000);
        }
        vid.muted = true;
        vid.play().catch(() => {
          // Autoplay still blocked: retry muted, then tell the user.
          vid.muted = true;
          vid.play().catch(() => showToast('▶️ اضغط زر التشغيل في الفيديو لبدء البث'));
        });
        updateDvrBarVisibility();
        revealSlotHud(idx);
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, levelData) => {
        const lvlObj = hls.levels?.[levelData.level];
        const badge = document.getElementById(`slotResBadge_${idx}`);
        if (badge && lvlObj) {
          const label = formatLevelLabel(lvlObj, levelData.level, false);
          badge.textContent = slot.manualQuality === 'max'
            ? `⚡ MAX (${label})`
            : slot.manualQuality === 'auto'
              ? `Auto (${label})`
              : label;
          badge.style.display = 'inline-block';
        }
      });

      // TEMPORARY diagnostics v6.4: fragments never load (no FRAG-BUF,
      // no HLS-ERR, video waiting at t=54.2 rs=0 buf=0). Log each
      // pipeline stage so the next screenshot shows exactly where it stops.
      hls.on(Hls.Events.MEDIA_ATTACHING, () => hlsDebug('MEDIA-ATTACHING'));
      hls.on(Hls.Events.MEDIA_ATTACHED, () => hlsDebug('MEDIA-ATTACHED'));
      hls.on(Hls.Events.BUFFER_CREATED, (_, d) => {
        const tracks = d?.tracks ? Object.keys(d.tracks).join(',') : '?';
        hlsDebug(`BUFFER-CREATED tracks=${tracks}`);
      });
      hls.on(Hls.Events.BUFFER_CODECS, (_, d) => hlsDebug(`BUFFER-CODECS ${d?.videoCodec || '-'} / ${d?.audioCodec || '-'}`));
      let lvlLoadedLogged = false;
      hls.on(Hls.Events.LEVEL_LOADED, (_, d) => {
        if (!lvlLoadedLogged) {
          lvlLoadedLogged = true;
          const det = d?.details;
          hlsDebug(`LEVEL-LOADED lvl=${d?.level} live=${det?.live} frags=${det?.fragments?.length} firstSn=${det?.fragments?.[0]?.sn} targetdur=${det?.targetduration} totaldur=${det?.totalduration?.toFixed(1)}`);
        }
      });
      let fragLoadingLogged = false;
      hls.on(Hls.Events.FRAG_LOADING, (_, d) => {
        if (!fragLoadingLogged) {
          fragLoadingLogged = true;
          hlsDebug(`FRAG-LOADING sn=${d?.frag?.sn} lvl=${d?.frag?.level} start=${d?.frag?.start?.toFixed(1)} url=${d?.frag?.url ? shortSrc(d.frag.url) : '?'}`);
        }
      });
      let fragLoadedLogged = false;
      hls.on(Hls.Events.FRAG_LOADED, (_, d) => {
        if (!fragLoadedLogged) {
          fragLoadedLogged = true;
          hlsDebug(`FRAG-LOADED sn=${d?.frag?.sn} lvl=${d?.frag?.level}`);
        }
      });
      // TEMPORARY diagnostics v6.3: manifest+levels load fine now but the
      // picture stays black. Log fragment buffering + live video state.
      let fragBufLogged = false;
      hls.on(Hls.Events.FRAG_BUFFERED, (_, fragData) => {
        if (!fragBufLogged) {
          fragBufLogged = true;
          const f = fragData?.frag;
          hlsDebug(`FRAG-BUF sn=${f?.sn} lvl=${f?.level} start=${f?.start != null ? f.start.toFixed(1) : '?'} dur=${f?.duration}`);
        }
      });
      const vidStateLine = (tag) => {
        try {
          const b = vid.buffered.length ? vid.buffered.end(vid.buffered.length - 1) : 0;
          const srcKind = vid.src ? (vid.src.startsWith('blob:') ? 'blob' : vid.src.split(':')[0]) : '-';
          let sc = '?', lsp = '?', nll = '?';
          try {
            sc = hls.streamController ? hls.streamController.state : 'no-sc';
            const v = hls.liveSyncPosition;
            lsp = (v === null || v === undefined) ? 'null' : v.toFixed(1);
            nll = String(hls.nextLoadLevel);
          } catch (_) {}
          hlsDebug(`${tag} w=${vid.videoWidth} t=${vid.currentTime.toFixed(1)} rs=${vid.readyState} ns=${vid.networkState} src=${srcKind} sc=${sc} lsp=${lsp} nll=${nll} paused=${vid.paused} bufEnd=${b.toFixed(1)} rate=${vid.playbackRate} err=${vid.error ? vid.error.code : '-'}`);
        } catch (_) {}
      };
      vid.addEventListener('playing', () => vidStateLine('VID-PLAYING'));
      vid.addEventListener('waiting', () => vidStateLine('VID-WAITING'));
      vid.addEventListener('stalled', () => vidStateLine('VID-STALLED'));
      vid.addEventListener('error', () => vidStateLine('VID-ERROR'));
      const dbgIv = setInterval(() => {
        if (slot.hls !== hls) { clearInterval(dbgIv); return; }
        vidStateLine('VID-STATE');
      }, 10000);

      let retries = 0;
      hls.on(Hls.Events.ERROR, (_, errData) => {
        const code = errData?.response?.code || errData?.networkDetails?.status || '';
        const urlHost = errData?.context?.url ? shortSrc(unwrapProxiedUrl(errData.context.url)) : '';
        hlsDebug(`HLS-ERR ${errData?.type}/${errData?.details} fatal=${errData?.fatal} code=${code} ${urlHost} fragErr=${fragErrors} retry=${retries} fullProxy=${forceFullHlsProxy}`);
        if (errData.details === Hls.ErrorDetails.FRAG_LOAD_ERROR ||
            errData.details === Hls.ErrorDetails.FRAG_LOAD_TIMEOUT ||
            errData.details === Hls.ErrorDetails.BUFFER_STALLED_ERROR) {
          fragErrors++;
          if (!forceFullHlsProxy) {
            forceFullHlsProxy = true;
            hls.startLoad();
            return;
          }
          if (fragErrors >= 4) {
            clearWatchdog();
            activateSlotFallbackEmbed(idx, slug);
            return;
          }
        }

        if (errData.fatal) {
          if (!forceFullHlsProxy) {
            forceFullHlsProxy = true;
            retries++;
            hls.startLoad();
          } else if (retries < 2) {
            retries++;
            hls.startLoad();
          } else {
            clearWatchdog();
            activateSlotFallbackEmbed(idx, slug);
          }
        }
      });
    } else if (vid.canPlayType('application/vnd.apple.mpegurl')) {
      vid.muted = true;
      vid.src = proxiedUrl(playbackUrl);
      document.getElementById(`slotLoading_${idx}`).style.display = 'none';
      vid.play().catch(() => {});
      revealSlotHud(idx);
    } else {
      hlsDebug(`NO-HLS-NOR-NATIVE @${slug} -> embed`);
      activateSlotFallbackEmbed(idx, slug);
    }
  } catch (err) {
    hlsDebug(`EXCEPTION @${slug}: ${(err && err.message) || err} -> embed`);
    activateSlotFallbackEmbed(idx, slug);
  }

  updateNowPlayingBar();
  updateDockLiveDot();
}

function changeSlotQuality(idx, val) {
  const slot = slots[idx];
  const sel = document.getElementById(`slotQuality_${idx}`);
  const vid = document.getElementById(`slotVideo_${idx}`);
  slot.manualQuality = val;
  if (sel) sel.value = String(val);
  saveLiveSessionState();

  if (!slot.hls) {
    showToast('⚠️ تغيير الجودة متاح في وضع البث المباشر (HLS)');
    return;
  }

  if (val === 'max') {
    if (vid) vid.classList.add('max-crisp');
    if (slot.levels && slot.levels.length > 0) {
      const topIdx = slot.levels[0].idx;
      slot.hls.currentLevel = topIdx;
      slot.hls.nextLevel = topIdx;
      slot.hls.loadLevel = topIdx;
      const topLabel = formatLevelLabel(slot.levels[0].lvl, topIdx, false);
      const badge = document.getElementById(`slotResBadge_${idx}`);
      if (badge) {
        badge.textContent = `⚡ MAX (${topLabel})`;
        badge.style.display = 'inline-block';
      }
      showToast(`⚡ الشاشة ${idx + 1}: تم قفل أعلى جودة متوفرة MAX (${topLabel})`);
    }
    return;
  }

  if (vid) vid.classList.remove('max-crisp');

  if (val === 'auto') {
    slot.hls.currentLevel = -1;
    slot.hls.nextLevel = -1;
    slot.hls.loadLevel = -1;
    showToast(`🎞️ الشاشة ${idx + 1}: جودة تلقائية (Auto)`);
  } else {
    const lvlIdx = parseInt(val, 10);
    if (!Number.isNaN(lvlIdx)) {
      slot.hls.currentLevel = lvlIdx;
      slot.hls.nextLevel = lvlIdx;
      slot.hls.loadLevel = lvlIdx;
      const chosenText = sel?.options[sel.selectedIndex]?.textContent || `${lvlIdx}`;
      showToast(`🎞️ الشاشة ${idx + 1}: تم تغيير الجودة إلى ${chosenText}`);
    }
  }
}

function toggleSlotPlayPause(idx) {
  const vid = document.getElementById(`slotVideo_${idx}`);
  if (!vid) return;
  if (vid.paused) {
    vid.play().catch(() => {});
  } else {
    vid.pause();
  }
  revealSlotHud(idx);
}

function nudgeSlotVideo(idx, deltaSec) {
  const vid = document.getElementById(`slotVideo_${idx}`);
  if (!vid || !vid.seekable || !vid.seekable.length) return;
  const start = vid.seekable.start(0);
  const end = vid.seekable.end(vid.seekable.length - 1);
  vid.currentTime = Math.max(start, Math.min(end, vid.currentTime + deltaSec));
  revealSlotHud(idx);
}

function jumpSlotToLive(idx) {
  const vid = document.getElementById(`slotVideo_${idx}`);
  if (!vid || !vid.seekable || !vid.seekable.length) return;
  vid.currentTime = vid.seekable.end(vid.seekable.length - 1);
  vid.playbackRate = 1;
  if (idx === activeSlotIndex) {
    const range = document.getElementById('dvrRange');
    if (range) range.value = 0;
    document.getElementById('dvrOffsetLabel').textContent = 'مباشر (0s)';
  }
  updateSlotLiveStatsUI(idx);
  revealSlotHud(idx);
}

function toggleSlotMute(idx) {
  const vid = document.getElementById(`slotVideo_${idx}`);
  if (!vid) return;
  vid.muted = !vid.muted;
  const icon = vid.muted ? '🔇' : (vid.volume < 0.5 ? '🔉' : '🔊');
  const botBtn = document.getElementById(`slotMuteBtn_${idx}`);
  const topBtn = document.getElementById(`slotTopMuteBtn_${idx}`);
  const slider = document.getElementById(`slotVolSlider_${idx}`);
  const pctEl = document.getElementById(`slotVolPct_${idx}`);
  if (botBtn) botBtn.textContent = icon;
  if (topBtn) topBtn.textContent = icon;
  if (slider) slider.value = vid.muted ? 0 : Math.round(vid.volume * 100);
  if (pctEl) pctEl.textContent = vid.muted ? '0%' : `${Math.round(vid.volume * 100)}%`;
  revealSlotHud(idx);
}

// ============================================================================
// FULLSCREEN ENGINE (NATIVE FULLSCREEN + TABLET PSEUDO-FULLSCREEN FALLBACK)
// ============================================================================
function updateFullscreenButtonsUI(idx, isFs) {
  const topBtn = document.getElementById(`slotFsBtn_${idx}`);
  const botBtn = document.getElementById(`slotFsBottomBtn_${idx}`);
  if (topBtn) {
    topBtn.textContent = isFs ? '🗗' : '⛶';
    topBtn.classList.toggle('fs-active', isFs);
  }
  if (botBtn) {
    botBtn.textContent = isFs ? '🗗 تصغير' : '⛶ تكبير';
    botBtn.classList.toggle('fs-active', isFs);
  }
}

function exitAllFullscreen() {
  document.querySelectorAll('.slot-box.pseudo-fullscreen').forEach((el, i) => {
    el.classList.remove('pseudo-fullscreen');
    const slotId = parseInt(el.id.replace('slotBox_', ''), 10);
    if (!Number.isNaN(slotId)) updateFullscreenButtonsUI(slotId, false);
  });
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document).catch?.(() => {});
  }
  try { screen.orientation?.unlock?.(); } catch (_) {}
}

async function toggleSlotFullscreen(idx) {
  const box = document.getElementById(`slotBox_${idx}`);
  if (!box) return;

  const isCurrentlyFs =
    box.classList.contains('pseudo-fullscreen') ||
    document.fullscreenElement === box ||
    document.webkitFullscreenElement === box;

  if (isCurrentlyFs) {
    exitAllFullscreen();
    return;
  }

  exitAllFullscreen();
  box.classList.add('pseudo-fullscreen');
  updateFullscreenButtonsUI(idx, true);
  revealSlotHud(idx);

  try {
    if (box.requestFullscreen) {
      await box.requestFullscreen();
    } else if (box.webkitRequestFullscreen) {
      await box.webkitRequestFullscreen();
    }
    try { await screen.orientation?.lock?.('landscape'); } catch (_) {}
  } catch (_) {
    // Keep pseudo-fullscreen active seamlessly on tablet/iPad browsers that restrict native fullscreen
  }
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    document.querySelectorAll('.slot-box.pseudo-fullscreen').forEach(el => {
      el.classList.remove('pseudo-fullscreen');
      const slotId = parseInt(el.id.replace('slotBox_', ''), 10);
      if (!Number.isNaN(slotId)) updateFullscreenButtonsUI(slotId, false);
    });
  }
});

function reloadSlot(idx) {
  if (slots[idx].slug) loadChannelIntoSlot(idx, slots[idx].slug);
}

function playChannelInActiveSlot(slug) {
  switchRoom('live');
  loadChannelIntoSlot(activeSlotIndex, slug);
}

function playFromLiveInput() {
  const inp = document.getElementById('liveQuickInput');
  const slug = extractSlug(inp.value);
  if (!slug) return showToast('⚠️ اكتب اسم قناة صحيح');
  inp.value = '';
  loadChannelIntoSlot(activeSlotIndex, slug);
}

function toggleGlobalStreamMode() {
  globalStreamMode = globalStreamMode === 'hls' ? 'embed' : 'hls';
  const btn = document.getElementById('globalStreamModeBtn');
  btn.textContent = globalStreamMode === 'hls' ? '⚡ بث مباشر (HLS)' : '🎬 مشغل Kick (Embed)';
  if (slots[activeSlotIndex].slug) reloadSlot(activeSlotIndex);
}

function updateNowPlayingBar() {
  const s = slots[activeSlotIndex];
  const np = document.getElementById('nowPlaying');
  const st = document.getElementById('liveState');
  if (s && s.slug) {
    np.textContent = `📺 الشاشة ${activeSlotIndex + 1}: @${s.slug} ${s.title ? '— ' + s.title : ''}`;
    st.textContent = s.isLive ? `● مباشر (${formatNum(s.viewers)})` : 'مشغل مدمج';
  } else {
    np.textContent = I18N[prefs.lang].no_channel_selected;
    st.textContent = '';
  }
}

function updateDockLiveDot() {
  const anyActive = slots.some(s => Boolean(s.slug));
  document.getElementById('dockLiveDot').classList.toggle('on', anyActive);
}

// ============================================================================
// 7. MULTI-TAB REAL-TIME NATIVE CHAT & RESIZER
// ============================================================================
const sideChatConnections = {};

function appendSideChatMessage(slug, senderName, senderIdentity, content, msgId = null) {
  const pane = document.getElementById(`chatFrame_${slug}`);
  const feed = document.getElementById(`sideChatFeed_${slug}`);
  if (!pane || !feed || !content) return;

  const conn = sideChatConnections[slug];
  if (conn) {
    if (!conn.seen) conn.seen = new Set();
    const key = msgId ? String(msgId) : `${senderName}:${content}:${Math.floor(Date.now() / 1500)}`;
    if (conn.seen.has(key)) return;
    conn.seen.add(key);
    if (conn.seen.size > 600) {
      const first = conn.seen.values().next().value;
      conn.seen.delete(first);
    }
  }

  const wasNearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 90;
  const row = document.createElement('div');
  row.className = 'side-chat-msg';
  if (msgId) row.dataset.msgId = String(msgId);
  const color = senderIdentity?.color || '#53fc18';
  const badgeHtml = formatKickSenderBadges(senderIdentity);
  row.innerHTML = `${badgeHtml}<span class="side-chat-user" style="color:${escapeHtmlSafe(color)}">${escapeHtmlSafe(senderName || 'user')}:</span><span class="side-chat-text">${formatKickEmotesText(content)}</span>`;
  feed.appendChild(row);

  while (feed.children.length > 140) {
    feed.removeChild(feed.firstChild);
  }
  if (wasNearBottom) {
    feed.scrollTop = feed.scrollHeight;
  }
}

function disconnectSideChat(slug) {
  const conn = sideChatConnections[slug];
  if (!conn) return;
  if (conn.pollTimer) clearInterval(conn.pollTimer);
  if (conn.pingTimer) clearInterval(conn.pingTimer);
  if (conn.reconnectTimer) clearTimeout(conn.reconnectTimer);
  if (conn.ws) {
    try {
      conn.ws.onclose = null;
      conn.ws.close();
    } catch (_) {}
  }
  delete sideChatConnections[slug];
}

async function connectSideChatStream(slug) {
  disconnectSideChat(slug);
  const statusEl = document.getElementById(`sideChatStatus_${slug}`);
  const feedEl = document.getElementById(`sideChatFeed_${slug}`);
  if (feedEl) feedEl.innerHTML = '';
  if (statusEl) statusEl.textContent = '🟡 جاري الاتصال بالشات المباشر...';

  const conn = { seen: new Set(), ws: null, pollTimer: null, pingTimer: null, reconnectTimer: null };
  sideChatConnections[slug] = conn;

  let meta = channelMetaCache[slug];
  if (!meta || (!meta.chatroom?.id && !meta.id)) {
    try { meta = await fetchKickChannel(slug); } catch (_) {}
  }
  if (sideChatConnections[slug] !== conn) return;

  const channelId = meta?.id || null;
  const chatroomId = meta?.chatroom?.id || null;

  const pollOnce = async (limit = 35) => {
    if (!channelId || sideChatConnections[slug] !== conn) return;
    if (conn.ws && conn.ws.readyState === WebSocket.OPEN && limit > 15) return;
    const msgs = await fetchKickMessagesResilient(channelId);
    msgs.slice().reverse().slice(-limit).forEach(m => {
      appendSideChatMessage(slug, m?.sender?.username, m?.sender?.identity, m?.content, m?.id);
    });
  };

  if (channelId) {
    pollOnce(15);
    conn.pollTimer = setInterval(() => pollOnce(40), 1500);
  }

  if (chatroomId) {
    const startWs = (attempt = 0) => {
      if (sideChatConnections[slug] !== conn) return;
      try {
        const ws = new WebSocket(KICK_PUSHER_WS);
        conn.ws = ws;
        const sub = () => {
          if (ws.readyState !== WebSocket.OPEN) return;
          [`chatrooms.${chatroomId}.v2`, `chatrooms.${chatroomId}`].forEach(ch => {
            ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: ch } }));
          });
        };
        ws.onopen = () => {
          if (statusEl) statusEl.textContent = `🟢 شات @${slug} متصل لحظياً`;
          sub();
          if (conn.pingTimer) clearInterval(conn.pingTimer);
          conn.pingTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event: 'pusher:ping', data: {} }));
          }, 20000);
        };
        ws.onmessage = ev => {
          try {
            const pkt = JSON.parse(ev.data);
            if (pkt.event === 'pusher:connection_established') {
              if (statusEl) statusEl.textContent = `🟢 شات @${slug} متصل لحظياً`;
              sub();
              return;
            }
            if (pkt.event === 'pusher:ping') {
              ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
              return;
            }
            if (pkt.event && pkt.event.includes('ChatMessageEvent')) {
              const payload = typeof pkt.data === 'string' ? JSON.parse(pkt.data) : pkt.data;
              appendSideChatMessage(slug, payload?.sender?.username, payload?.sender?.identity, payload?.content, payload?.id);
            }
          } catch (_) {}
        };
        ws.onclose = () => {
          if (conn.pingTimer) clearInterval(conn.pingTimer);
          if (sideChatConnections[slug] === conn) {
            if (statusEl) statusEl.textContent = '🟡 إعادة الاتصال بالشات...';
            conn.reconnectTimer = setTimeout(() => startWs(attempt + 1), Math.min(3000, 400 * Math.pow(1.5, attempt)));
          }
        };
        ws.onerror = () => { try { ws.close(); } catch (_) {} };
      } catch (_) {}
    };
    startWs(0);
  } else if (statusEl) {
    statusEl.textContent = `💬 شات @${slug} جاهز للإرسال`;
  }
}

function ensureChatTab(slug) {
  const tabs = document.getElementById('chatTabs');
  const frames = document.getElementById('chatFrames');
  document.getElementById('chatEmpty').style.display = 'none';

  if (!document.getElementById(`chatTab_${slug}`)) {
    const btn = document.createElement('button');
    btn.className = 'chat-tab-btn';
    btn.id = `chatTab_${slug}`;
    btn.textContent = `@${slug}`;
    btn.onclick = () => activateChatTab(slug);
    tabs.appendChild(btn);

    const pane = document.createElement('div');
    pane.className = 'side-chat-pane';
    pane.id = `chatFrame_${slug}`;
    pane.innerHTML = `
      <div class="side-chat-status">
        <span id="sideChatStatus_${slug}">🟡 جاري الاتصال بالشات...</span>
        <a href="https://kick.com/popout/${encodeURIComponent(slug)}/chat" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:none;font-size:11px;">↗ نافذة Kick</a>
      </div>
      <div class="side-chat-feed" id="sideChatFeed_${slug}"></div>
    `;
    frames.appendChild(pane);
    connectSideChatStream(slug);
  }
}

let activeChatSlug = '';
function reloadActiveSideChat() {
  const slug = activeChatSlug || slots[activeSlotIndex]?.slug;
  if (!slug) return;
  connectSideChatStream(slug);
  showToast(`🔄 تم تحديث شات @${slug}`);
}

function activateChatTab(slug) {
  activeChatSlug = slug;
  updateChatComposerTarget();
  document.querySelectorAll('.chat-tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('#chatFrames .side-chat-pane, #chatFrames iframe').forEach(f => f.classList.remove('active'));
  const b = document.getElementById(`chatTab_${slug}`);
  const f = document.getElementById(`chatFrame_${slug}`);
  if (b) b.classList.add('active');
  if (f) f.classList.add('active');
  saveLiveSessionState();
}

function toggleChat() {
  chatVisible = !chatVisible;
  document.getElementById('stage').classList.toggle('chat-hidden', !chatVisible);
  saveLiveSessionState();
}

function toggleTheater() {
  theaterMode = !theaterMode;
  document.getElementById('stage').classList.toggle('theater', theaterMode);
  document.getElementById('theaterBtn').classList.toggle('active', theaterMode);
  revealSlotHud(activeSlotIndex);
  saveLiveSessionState();
}

(function initChatResizer() {
  const resizer = document.getElementById('chatResizer');
  if (!resizer) return;
  let dragging = false;

  resizer.addEventListener('mousedown', () => { dragging = true; });
  resizer.addEventListener('dblclick', () => {
    document.documentElement.style.setProperty('--chat-w', '340px');
  });
  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    const isRtl = document.documentElement.dir === 'rtl';
    const newW = isRtl ? e.clientX - 14 : window.innerWidth - e.clientX - 14;
    const clamped = Math.max(260, Math.min(620, newW));
    document.documentElement.style.setProperty('--chat-w', `${clamped}px`);
  });
  window.addEventListener('mouseup', () => { dragging = false; });
})();

// ============================================================================
// 8. DVR TIME-SHIFT, DIRECT CLIPPING, RECORDING, EDITOR & MONTAGE STUDIO
// ============================================================================
let mediaRecorder = null;
let recordedChunks = [];
let momentMarkers = [];
let autoClipRecorder = null;
let autoClipChunks = [];
let editorBlobUrl = null;
let activeViewClip = null;
let montageSelection = [];

function updateDvrBarVisibility() {
  const slot = slots[activeSlotIndex];
  const bar = document.getElementById('dvrBar');
  if (slot && slot.mode === 'hls' && slot.hls) {
    bar.style.display = 'flex';
  } else {
    bar.style.display = 'none';
  }
}

function scrubHlsDvr(val) {
  const vid = document.getElementById(`slotVideo_${activeSlotIndex}`);
  if (!vid || !vid.seekable || !vid.seekable.length) return;
  const end = vid.seekable.end(vid.seekable.length - 1);
  const offset = parseFloat(val);
  vid.currentTime = Math.max(vid.seekable.start(0), end + offset);
  document.getElementById('dvrOffsetLabel').textContent = offset === 0 ? 'مباشر (0s)' : `${offset}s`;
}

function nudgeDvr(delta) {
  const range = document.getElementById('dvrRange');
  const next = Math.max(-300, Math.min(0, parseFloat(range.value) + delta));
  range.value = next;
  scrubHlsDvr(next);
}

function jumpDvrToLive() {
  const range = document.getElementById('dvrRange');
  range.value = 0;
  scrubHlsDvr(0);
}

async function captureDirectHlsDvrClip() {
  const slot = slots[activeSlotIndex];
  const vid = document.getElementById(`slotVideo_${activeSlotIndex}`);
  if (!slot || slot.mode !== 'hls' || !vid || !vid.captureStream) {
    showToast('⚠️ ميزة القص المباشر تعمل مع البث المدمج (HLS) فقط');
    return;
  }

  try {
    const stream = vid.captureStream();
    const chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
    rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      openEditorWithBlob(blob, slot.slug || 'clip');
    };
    setBusy(true, '🔴 جاري التقاط 8 ثوانٍ من البث المباشر...');
    rec.start();
    setTimeout(() => {
      if (rec.state === 'recording') rec.stop();
      setBusy(false);
    }, 8000);
  } catch (err) {
    setBusy(false);
    showToast('⚠️ تعذر التقاط الفيديو: ' + err.message);
  }
}

async function toggleRecording() {
  const btn = document.getElementById('recBtn');
  const pill = document.getElementById('recPill');
  const markerBtn = document.getElementById('markerBtn');

  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    btn.classList.remove('active');
    btn.textContent = I18N[prefs.lang].btn_record;
    pill.classList.remove('recording');
    document.getElementById('recPillText').textContent = I18N[prefs.lang].status_ready;
    markerBtn.style.display = 'none';
    return;
  }

  try {
    const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    recordedChunks = [];
    momentMarkers = [];
    const startTs = Date.now();
    mediaRecorder = new MediaRecorder(displayStream, { mimeType: 'video/webm' });
    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      displayStream.getTracks().forEach(t => t.stop());
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      openEditorWithBlob(blob, slots[activeSlotIndex]?.slug || 'recording');
    };
    mediaRecorder.start();
    mediaRecorder._startTs = startTs;

    btn.classList.add('active');
    btn.textContent = '⏹ إيقاف التسجيل';
    pill.classList.add('recording');
    document.getElementById('recPillText').textContent = 'REC';
    markerBtn.style.display = 'inline-flex';
  } catch (err) {
    showToast('⚠️ تم إلغاء مشاركة الشاشة');
  }
}

function addMomentMarker() {
  if (!mediaRecorder || mediaRecorder.state !== 'recording') return;
  const sec = ((Date.now() - mediaRecorder._startTs) / 1000).toFixed(1);
  momentMarkers.push(Number(sec));
  showToast(`🚩 تم حفظ علامة لحظة عند ${sec}s`);
}

function toggleAutoClip() {
  const btn = document.getElementById('autoClipBtn');
  const saveBtn = document.getElementById('saveAutoClipBtn');
  const vid = document.getElementById(`slotVideo_${activeSlotIndex}`);

  if (autoClipRecorder && autoClipRecorder.state === 'recording') {
    autoClipRecorder.stop();
    autoClipRecorder = null;
    btn.classList.remove('active');
    saveBtn.style.display = 'none';
    showToast('⏹ تم إيقاف Auto-Clip');
    return;
  }

  if (!vid || !vid.captureStream || !slots[activeSlotIndex].slug) {
    showToast('⚠️ شغّل بثاً مباشراً (HLS) أولاً لتفعيل Auto-Clip');
    return;
  }

  autoClipChunks = [];
  const stream = vid.captureStream();
  autoClipRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  autoClipRecorder.ondataavailable = e => {
    if (e.data.size > 0) {
      autoClipChunks.push(e.data);
      const maxChunks = parseInt(document.getElementById('autoClipDur').value, 10) || 30;
      if (autoClipChunks.length > maxChunks) autoClipChunks.shift();
    }
  };
  autoClipRecorder.start(1000);
  btn.classList.add('active');
  saveBtn.style.display = 'inline-flex';
  showToast('⏺ Auto-Clip يعمل الآن في الخلفية');
}

function changeAutoClipDuration() {
  const val = document.getElementById('autoClipDur').value;
  prefs.autoClipSec = parseInt(val, 10);
  savePrefs();
}

function syncAutoClipFromSettings(val) {
  document.getElementById('autoClipDur').value = val;
  changeAutoClipDuration();
}

function saveAutoClip() {
  if (!autoClipChunks.length) return showToast('⚠️ لا توجد ثوانٍ مسجلة بعد');
  const blob = new Blob(autoClipChunks, { type: 'video/webm' });
  openEditorWithBlob(blob, `${slots[activeSlotIndex]?.slug || 'autoclip'}-highlight`);
}

function handleVideoUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  openEditorWithBlob(file, file.name.replace(/\.[^.]+$/, ''));
  e.target.value = '';
}

function openEditorWithBlob(blob, defaultName = 'clip') {
  if (editorBlobUrl) URL.revokeObjectURL(editorBlobUrl);
  editorBlobUrl = URL.createObjectURL(blob);
  const edVid = document.getElementById('editorVideo');
  edVid.src = editorBlobUrl;
  document.getElementById('clipName').value = defaultName;

  const markersBox = document.getElementById('editorMarkers');
  markersBox.innerHTML = momentMarkers.map(m =>
    `<button class="btn ghost xs" onclick="document.getElementById('editorVideo').currentTime=${m}">🚩 ${m}s</button>`
  ).join('');

  edVid.onloadedmetadata = () => {
    const dur = Math.max(1, edVid.duration || 10);
    const sR = document.getElementById('startRange');
    const eR = document.getElementById('endRange');
    sR.max = dur;
    eR.max = dur;
    sR.value = 0;
    eR.value = dur;
    updateTrimUI();
  };

  document.getElementById('editorModal').classList.add('open');
}

function closeEditor() {
  document.getElementById('editorModal').classList.remove('open');
  const edVid = document.getElementById('editorVideo');
  edVid.pause();
}

function updateTrimUI() {
  const sR = document.getElementById('startRange');
  const eR = document.getElementById('endRange');
  const max = parseFloat(eR.max) || 10;
  let s = parseFloat(sR.value);
  let e = parseFloat(eR.value);
  if (s >= e) { s = Math.max(0, e - 0.5); sR.value = s; }

  document.getElementById('startVal').textContent = formatDuration(s);
  document.getElementById('endVal').textContent = formatDuration(e);

  const rangeEl = document.getElementById('trimRange');
  rangeEl.style.left = `${(s / max) * 100}%`;
  rangeEl.style.width = `${((e - s) / max) * 100}%`;
}

document.getElementById('startRange')?.addEventListener('input', updateTrimUI);
document.getElementById('endRange')?.addEventListener('input', updateTrimUI);

function nudgeTime(sec) {
  const v = document.getElementById('editorVideo');
  v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + sec));
}

function setStartFromPlayhead() {
  const v = document.getElementById('editorVideo');
  document.getElementById('startRange').value = v.currentTime;
  updateTrimUI();
}

function setEndFromPlayhead() {
  const v = document.getElementById('editorVideo');
  document.getElementById('endRange').value = v.currentTime;
  updateTrimUI();
}

function onAspectChange() {
  const val = document.getElementById('exportAspect').value;
  document.getElementById('camCorner').style.display = val === '9:16-split' ? 'inline-block' : 'none';
}

function onSpeedChange() {
  const spd = parseFloat(document.getElementById('clipSpeed').value) || 1;
  document.getElementById('editorVideo').playbackRate = spd;
}

function previewSegment() {
  const v = document.getElementById('editorVideo');
  const s = parseFloat(document.getElementById('startRange').value) || 0;
  v.currentTime = s;
  v.play().catch(() => {});
}

function grabHighResFrame() {
  const v = document.getElementById('editorVideo');
  const c = document.createElement('canvas');
  c.width = v.videoWidth || 1280;
  c.height = v.videoHeight || 720;
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `QORT-frame-${Date.now()}.png`;
  a.click();
  showToast('📸 تم حفظ الصورة بجودة عالية');
}

function openClipsDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('qort_clips_db', 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('clips')) {
        db.createObjectStore('clips', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveClip(downloadToo = false) {
  const v = document.getElementById('editorVideo');
  const title = document.getElementById('clipName').value.trim() || `QORT Clip ${new Date().toLocaleTimeString()}`;
  const start = parseFloat(document.getElementById('startRange').value) || 0;
  const end = parseFloat(document.getElementById('endRange').value) || (v.duration || 5);
  const dur = Math.max(1, end - start);

  try {
    setBusy(true, '💾 جاري حفظ الكليب في المكتبة...');
    const res = await fetch(editorBlobUrl);
    const blob = await res.blob();

    const clipObj = {
      id: 'clip_' + Date.now(),
      title,
      streamer: slots[activeSlotIndex]?.slug || 'kick',
      duration: dur,
      size: blob.size,
      createdAt: Date.now(),
      blob
    };

    const db = await openClipsDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('clips', 'readwrite');
      tx.objectStore('clips').put(clipObj);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });

    if (downloadToo) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${title}.webm`;
      a.click();
    }

    setBusy(false);
    closeEditor();
    showToast('✅ تم حفظ الكليب في الاستوديو');
    renderClips();
  } catch (err) {
    setBusy(false);
    showToast('⚠️ حدث خطأ أثناء الحفظ');
  }
}

async function getAllClipsFromDB() {
  const db = await openClipsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('clips', 'readonly');
    const req = tx.objectStore('clips').getAll();
    req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error);
  });
}

async function renderClips() {
  const grid = document.getElementById('clipsGrid');
  if (!grid) return;
  const filter = (document.getElementById('clipsFilter')?.value || '').toLowerCase();
  const clips = await getAllClipsFromDB();

  const totalBytes = clips.reduce((acc, c) => acc + (c.size || 0), 0);
  document.getElementById('clipsCount').textContent =
    `${clips.length} كليب • ${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;

  const filtered = clips.filter(c =>
    c.title.toLowerCase().includes(filter) || (c.streamer || '').toLowerCase().includes(filter)
  );

  if (!filtered.length) {
    grid.innerHTML = `<div style="color:var(--muted);font-size:13px;padding:14px;">لا توجد كليبات محفوظة بعد — اضغط "قص فوري (DVR)" أثناء مشاهدة أي بث!</div>`;
    return;
  }

  grid.innerHTML = filtered.map(c => {
    const url = URL.createObjectURL(c.blob);
    return `
      <div class="clip-card">
        <div class="clip-thumb" onclick="openViewClip('${c.id}')">
          <video src="${url}" muted preload="metadata"></video>
          <span class="clip-dur-badge">${formatDuration(c.duration)}</span>
        </div>
        <div class="clip-body">
          <div class="clip-title">${c.title}</div>
          <div style="font-size:11.5px;color:var(--muted);">@${c.streamer}</div>
          <div class="clip-actions">
            <button class="btn primary xs" onclick="openViewClip('${c.id}')">▶ مشاهدة</button>
            <button class="btn ghost xs" onclick="deleteClip('${c.id}')">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function openViewClip(id) {
  const clips = await getAllClipsFromDB();
  const c = clips.find(x => x.id === id);
  if (!c) return;
  activeViewClip = c;
  document.getElementById('viewTitle').textContent = c.title;
  document.getElementById('viewVideo').src = URL.createObjectURL(c.blob);
  document.getElementById('viewModal').classList.add('open');
}

function closeView() {
  document.getElementById('viewModal').classList.remove('open');
  document.getElementById('viewVideo').pause();
}

function downloadViewed() {
  if (!activeViewClip) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(activeViewClip.blob);
  a.download = `${activeViewClip.title}.webm`;
  a.click();
}

async function shareViewed() {
  if (!activeViewClip) return;
  if (navigator.share) {
    const file = new File([activeViewClip.blob], `${activeViewClip.title}.webm`, { type: 'video/webm' });
    navigator.share({ title: activeViewClip.title, files: [file] }).catch(() => {});
  } else {
    downloadViewed();
  }
}

async function renameViewed() {
  if (!activeViewClip) return;
  const nextName = prompt('أدخل الاسم الجديد للكليب:', activeViewClip.title);
  if (!nextName || !nextName.trim()) return;
  activeViewClip.title = nextName.trim();
  const db = await openClipsDB();
  const tx = db.transaction('clips', 'readwrite');
  tx.objectStore('clips').put(activeViewClip);
  tx.oncomplete = () => {
    document.getElementById('viewTitle').textContent = activeViewClip.title;
    renderClips();
  };
}

async function deleteClip(id) {
  const db = await openClipsDB();
  const tx = db.transaction('clips', 'readwrite');
  tx.objectStore('clips').delete(id);
  tx.oncomplete = () => {
    showToast('🗑️ تم حذف الكليب');
    renderClips();
  };
}

async function openMontageModal() {
  montageSelection = [];
  const clips = await getAllClipsFromDB();
  const avail = document.getElementById('montageAvailable');
  avail.innerHTML = clips.map(c => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:12.5px;">
      <span>${c.title} (${formatDuration(c.duration)})</span>
      <button class="btn primary xs" onclick="addClipToMontage('${c.id}')">＋</button>
    </div>
  `).join('') || '<div style="color:var(--muted);font-size:12px;">احفظ كليبات أولاً</div>';
  renderMontageSelected();
  document.getElementById('montageModal').classList.add('open');
}

function closeMontageModal() {
  document.getElementById('montageModal').classList.remove('open');
}

async function addClipToMontage(id) {
  const clips = await getAllClipsFromDB();
  const found = clips.find(c => c.id === id);
  if (found) {
    montageSelection.push(found);
    renderMontageSelected();
  }
}

function renderMontageSelected() {
  const box = document.getElementById('montageSelected');
  const total = montageSelection.reduce((s, c) => s + (c.duration || 0), 0);
  document.getElementById('montageTotalDur').textContent = formatDuration(total);
  box.innerHTML = montageSelection.map((c, i) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:12.5px;">
      <span>${i + 1}. ${c.title}</span>
      <button class="btn ghost xs" onclick="montageSelection.splice(${i},1);renderMontageSelected()">✕</button>
    </div>
  `).join('');
}

async function buildMontage() {
  if (montageSelection.length < 2) {
    showToast('⚠️ اختر كليبين على الأقل لدمج المونتاج');
    return;
  }
  setBusy(true, '✨ جاري دمج الكليبات في مونتاج واحد...');
  const mergedBlob = new Blob(montageSelection.map(c => c.blob), { type: 'video/webm' });
  const totalDur = montageSelection.reduce((s, c) => s + (c.duration || 0), 0);
  const title = document.getElementById('montageTitle').value.trim() || `QORT Montage ${new Date().toLocaleDateString()}`;

  const db = await openClipsDB();
  const tx = db.transaction('clips', 'readwrite');
  tx.objectStore('clips').put({
    id: 'montage_' + Date.now(),
    title,
    streamer: 'montage',
    duration: totalDur,
    size: mergedBlob.size,
    createdAt: Date.now(),
    blob: mergedBlob
  });
  tx.oncomplete = () => {
    setBusy(false);
    closeMontageModal();
    showToast('🎬 تم إنشاء وحفظ المونتاج بنجاح!');
    renderClips();
  };
}

// ============================================================================
// 9. FAVORITES, SQUADS & HISTORY
// ============================================================================
function toggleFavorite(slug) {
  const idx = favorites.indexOf(slug);
  if (idx >= 0) {
    favorites.splice(idx, 1);
    showToast(`تمت إزالة @${slug} من المفضلة`);
  } else {
    favorites.unshift(slug);
    showToast(`❤️ تمت إضافة @${slug} للمفضلة`);
  }
  saveFavorites();
  renderFavoritesRoom();
  renderFeaturedCreators();
}

function addFavoriteFromLive() {
  const slug = slots[activeSlotIndex]?.slug;
  if (!slug) return showToast('⚠️ لا توجد قناة نشطة');
  if (!favorites.includes(slug)) {
    favorites.unshift(slug);
    saveFavorites();
    renderFavoritesRoom();
    showToast(`❤️ تمت إضافة @${slug} للمفضلة`);
  }
}

function addFavoriteFromRoom() {
  const inp = document.getElementById('favAddInput');
  const slug = extractSlug(inp.value);
  if (!slug) return;
  inp.value = '';
  if (!favorites.includes(slug)) {
    favorites.unshift(slug);
    saveFavorites();
    refreshAllStatuses(true);
  }
}

function renderFavoritesRoom() {
  const listEl = document.getElementById('favoritesList');
  const liveCount = favorites.filter(s => channelMetaCache[s]?.livestream?.is_live).length;
  document.getElementById('liveFavCount').textContent = `(${liveCount} مباشر من ${favorites.length})`;

  listEl.innerHTML = favorites.map(slug => {
    const d = channelMetaCache[slug];
    const isLive = Boolean(d?.livestream?.is_live);
    const av = d?.user?.profile_pic || 'https://kick.com/img/default-profile-pictures/default2.jpeg';
    return `
      <div class="streamer-tile">
        <div class="st-left" onclick="playChannelInActiveSlot('${slug}')">
          <img class="st-av" src="${av}" alt="${slug}">
          <div class="st-info">
            <div class="st-name">@${slug} ${isLive ? '<span class="live-pill-mini">LIVE</span>' : ''}</div>
            <div class="st-status">${isLive ? (d.livestream.session_title || 'مباشر') : 'أوفلاين'}</div>
          </div>
        </div>
        <button class="btn ghost xs" onclick="toggleFavorite('${slug}')">🗑️</button>
      </div>
    `;
  }).join('');

  renderSquads();
}

function renderSquads() {
  const html = squads.map((sq, idx) => `
    <div class="group-chip" onclick="launchSquad(${idx})">
      <span>▶ ${sq.name} (${sq.channels.length})</span>
      <span onclick="event.stopPropagation(); deleteSquad(${idx})" style="color:var(--danger);font-weight:900;">✕</span>
    </div>
  `).join('');
  document.getElementById('groupsBar').innerHTML = html;
  document.getElementById('liveGroupsQuick').innerHTML = html;
  document.getElementById('liveSquadsStrip').style.display = squads.length ? 'flex' : 'none';
}

function createStreamGroup() {
  const name = prompt('اسم المجموعة (مثال: سهرات الألعاب):');
  if (!name || !name.trim()) return;
  const raw = prompt('اكتب أسماء القنوات مفصولة بفاصلة (مثال: faisl, sxr, aboflah):');
  if (!raw) return;
  const channels = raw.split(',').map(extractSlug).filter(Boolean).slice(0, 4);
  if (!channels.length) return;
  squads.push({ name: name.trim(), channels });
  saveSquads();
  renderSquads();
  showToast('✅ تم إنشاء المجموعة بنجاح');
}

function deleteSquad(idx) {
  squads.splice(idx, 1);
  saveSquads();
  renderSquads();
}

function launchSquad(idx) {
  const sq = squads[idx];
  if (!sq || !sq.channels.length) return;
  switchRoom('live');
  const count = sq.channels.length;
  setLayout(count === 1 ? 1 : count === 2 ? 2 : 4);
  sq.channels.forEach((slug, i) => loadChannelIntoSlot(i, slug));
}

function addToHistory(slug) {
  watchHistory = [slug, ...watchHistory.filter(x => x !== slug)].slice(0, 10);
  saveHistory();
  renderHistoryBar();
}

function renderHistoryBar() {
  const bar = document.getElementById('historyBar');
  const chips = document.getElementById('historyChips');
  if (!watchHistory.length) {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  chips.innerHTML = watchHistory.map(slug =>
    `<button class="btn ghost xs" onclick="playChannelInActiveSlot('${slug}')">@${slug}</button>`
  ).join('');
}

// ============================================================================
// 10. PROFILE, STATS, AUTO-DJ, SYNC BAR, PIP, WAKELOCK, PWA & BACKUP
// ============================================================================
function renderProfileUI() {
  document.getElementById('headerDisplayName').textContent = userProfile.name;
  document.getElementById('settingsNamePreview').textContent = userProfile.name;
  document.getElementById('settingsKickHandlePreview').textContent = `@${userProfile.kickUser || 'qort_pro'}`;
  document.getElementById('settingsBioPreview').textContent = userProfile.bio;
  document.getElementById('homeGreeting').textContent = `أهلاً بك، ${userProfile.name} 👋`;

  document.getElementById('profDisplayName').value = userProfile.name;
  document.getElementById('profKickUser').value = userProfile.kickUser;
  document.getElementById('profBio').value = userProfile.bio;
  document.getElementById('profAvatarUrl').value = userProfile.avatarUrl;

  const avHtml = userProfile.avatarUrl
    ? `<img src="${userProfile.avatarUrl}" alt="av">`
    : (userProfile.presetIcon || (userProfile.name[0] || 'Q').toUpperCase());
  document.getElementById('headerAvatar').innerHTML = avHtml;
  document.getElementById('settingsAvatarPreview').innerHTML = avHtml;
}

function pickPresetAvatar(icon) {
  userProfile.presetIcon = icon;
  userProfile.avatarUrl = '';
  document.getElementById('profAvatarUrl').value = '';
  renderProfileUI();
}

function saveUserProfile() {
  userProfile.name = document.getElementById('profDisplayName').value.trim() || 'مشاهد QORT';
  userProfile.kickUser = extractSlug(document.getElementById('profKickUser').value) || 'qort_pro';
  userProfile.bio = document.getElementById('profBio').value.trim() || '';
  userProfile.avatarUrl = document.getElementById('profAvatarUrl').value.trim();
  localStorage.setItem(LS_KEYS.PROFILE, JSON.stringify(userProfile));
  renderProfileUI();
  showToast('💾 تم حفظ بيانات حسابك');
}

async function renderStatsUI() {
  const mins = Math.floor((watchStats.totalSeconds || 0) / 60);
  document.getElementById('statTotalWatch').textContent = `${mins} دقيقة`;
  const clips = await getAllClipsFromDB();
  document.getElementById('statClipsCount').textContent = String(clips.length);
  const totalClipSec = clips.reduce((s, c) => s + (c.duration || 0), 0);
  document.getElementById('statClipsDur').textContent = formatDuration(totalClipSec);

  const entries = Object.entries(watchStats.byChannel || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
  document.getElementById('topWatchedList').innerHTML = entries.map(([slug, sec], i) => `
    <div class="hk-row">
      <span>#${i + 1} @${slug}</span>
      <strong>${Math.max(1, Math.round(sec / 60))} دقيقة</strong>
    </div>
  `).join('') || '<div style="color:var(--muted);font-size:12.5px;">ابدأ بمشاهدة البثوث لتسجيل الإحصائيات</div>';
}

function resetWatchStats() {
  watchStats = { totalSeconds: 0, byChannel: {} };
  saveStats();
  renderStatsUI();
  showToast('🗑️ تم تصفير الإحصائيات');
}

setInterval(() => {
  const active = slots[activeSlotIndex];
  if (active && active.slug && currentRoom === 'live') {
    watchStats.totalSeconds = (watchStats.totalSeconds || 0) + 5;
    watchStats.byChannel[active.slug] = (watchStats.byChannel[active.slug] || 0) + 5;
    saveStats();
  }
}, 5000);

function toggleAutoDJ() {
  const btn = document.getElementById('autoDjBtn');
  if (autoDjTimer) {
    clearInterval(autoDjTimer);
    autoDjTimer = null;
    btn.classList.remove('active');
    showToast('🎛️ تم إيقاف Auto-DJ');
    return;
  }
  const sec = parseInt(document.getElementById('autoDjSec').value, 10) || 60;
  btn.classList.add('active');
  showToast(`🎛️ تم تفعيل Auto-DJ كل ${sec} ثانية`);
  autoDjTimer = setInterval(() => {
    const populated = slots.filter(s => Boolean(s.slug));
    if (populated.length < 2) return;
    const nextIdx = (activeSlotIndex + 1) % populated.length;
    setActiveSlot(populated[nextIdx].index);
  }, sec * 1000);
}

function restartAutoDJIfOn() {
  if (autoDjTimer) {
    toggleAutoDJ();
    toggleAutoDJ();
  }
}

function toggleSyncBar() {
  const bar = document.getElementById('syncBar');
  bar.classList.toggle('open');
  const list = document.getElementById('syncSlotsList');
  list.innerHTML = slots.filter(s => s.slug).map(s =>
    `<span class="group-chip">شاشة ${s.index + 1}: @${s.slug}</span>`
  ).join('');
}

function syncReloadAll() {
  slots.forEach((s, idx) => { if (s.slug) reloadSlot(idx); });
  showToast('🔄 تمت إعادة مزامنة جميع الشاشات');
}

async function toggleActivePiP() {
  const vid = document.getElementById(`slotVideo_${activeSlotIndex}`);
  if (!vid) return;
  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else if (vid.requestPictureInPicture) {
      await vid.requestPictureInPicture();
    }
  } catch (_) {
    showToast('⚠️ النافذة العائمة غير مدعومة لهذا المشغل');
  }
}

async function toggleWakeLock() {
  const btn = document.getElementById('wakeLockBtn');
  if (wakeLockSentinel) {
    await wakeLockSentinel.release();
    wakeLockSentinel = null;
    btn.classList.remove('active');
    showToast('☀️ تم إلغاء منع قفل الشاشة');
    return;
  }
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    btn.classList.add('active');
    showToast('☀️ الشاشة ستبقى مضاءة');
  } catch (_) {
    showToast('⚠️ المتصفح لا يدعم منع القفل');
  }
}

function toggleNotifications() {
  if (!('Notification' in window)) return showToast('⚠️ الإشعارات غير مدعومة');
  Notification.requestPermission().then(perm => {
    prefs.notifications = perm === 'granted';
    savePrefs();
    document.getElementById('notifBtn').classList.toggle('active', prefs.notifications);
    showToast(prefs.notifications ? '🔔 تم تفعيل الإشعارات' : '🔕 تم رفض الإشعارات');
  });
}

function toggleStickyMobile() {
  prefs.stickyMobile = !prefs.stickyMobile;
  savePrefs();
  document.body.classList.toggle('sticky-mobile', prefs.stickyMobile);
  document.getElementById('stickyMobileBtn').classList.toggle('active', prefs.stickyMobile);
}

function setDefaultStreamModeFromSettings(val) {
  prefs.defaultMode = val;
  globalStreamMode = val;
  savePrefs();
}

function renderHotkeysUI() {
  const box = document.getElementById('hotkeysList');
  const labels = {
    playPause: 'تشغيل / إيقاف مؤقت',
    mute: 'كتم الصوت',
    fullscreen: 'ملء الشاشة',
    theater: 'وضع المسرح',
    directClip: 'قص فوري (DVR)'
  };
  box.innerHTML = Object.entries(hotkeys).map(([k, code]) => `
    <div class="hk-row">
      <span>${labels[k] || k}</span>
      <span class="hk-key">${code}</span>
    </div>
  `).join('');
}

function resetKeybinds() {
  hotkeys = Object.assign({}, DEFAULT_HOTKEYS);
  localStorage.setItem(LS_KEYS.KEYS, JSON.stringify(hotkeys));
  renderHotkeysUI();
  showToast('↺ تمت استعادة الاختصارات الافتراضية');
}

function exportBackup() {
  const payload = { favorites, squads, watchHistory, userProfile, prefs, hotkeys };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `qort-pro-backup-${Date.now()}.json`;
  a.click();
}

function importBackup(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.favorites) { favorites = data.favorites; saveFavorites(); }
      if (data.squads) { squads = data.squads; saveSquads(); }
      if (data.userProfile) { userProfile = data.userProfile; localStorage.setItem(LS_KEYS.PROFILE, JSON.stringify(userProfile)); }
      showToast('✅ تم استيراد النسخة الاحتياطية');
      location.reload();
    } catch (_) {
      showToast('⚠️ ملف النسخة الاحتياطية غير صالح');
    }
  };
  reader.readAsText(file);
}

const globalSearchInput = document.getElementById('channelName');
const acBox = document.getElementById('autocompleteBox');

globalSearchInput.addEventListener('input', () => {
  const q = extractSlug(globalSearchInput.value);
  if (!q) {
    acBox.classList.remove('open');
    return;
  }
  const pool = Array.from(new Set([q, ...favorites, ...FEATURED_STREAMERS.map(f => f.slug)]))
    .filter(s => s.includes(q))
    .slice(0, 6);

  acBox.innerHTML = pool.map(slug => `
    <div class="ac-item" onclick="selectSearchChannel('${slug}')">
      <span>📺 @${slug}</span>
      <span style="color:var(--accent);font-size:11.5px;font-weight:800;">تشغيل ←</span>
    </div>
  `).join('');
  acBox.classList.add('open');
});

globalSearchInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const slug = extractSlug(globalSearchInput.value);
    if (slug) selectSearchChannel(slug);
  }
});

document.addEventListener('click', e => {
  if (!e.target.closest('.global-search')) acBox.classList.remove('open');
});

function selectSearchChannel(slug) {
  acBox.classList.remove('open');
  globalSearchInput.value = '';
  playChannelInActiveSlot(slug);
}

document.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  const vid = document.getElementById(`slotVideo_${activeSlotIndex}`);
  if (e.code === hotkeys.playPause && vid) {
    e.preventDefault();
    toggleSlotPlayPause(activeSlotIndex);
  } else if (e.code === hotkeys.mute) {
    toggleSlotMute(activeSlotIndex);
  } else if (e.code === hotkeys.theater) {
    toggleTheater();
  } else if (e.code === hotkeys.directClip) {
    captureDirectHlsDvrClip();
  } else if (e.code === hotkeys.fullscreen) {
    toggleSlotFullscreen(activeSlotIndex);
  } else if (e.code === 'Escape') {
    exitAllFullscreen();
  }
});

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.querySelectorAll('.pwa-install-trigger').forEach(b => b.style.display = 'inline-flex');
});

async function installPWA() {
  if (!deferredInstallPrompt) {
    showToast('📲 يمكنك تثبيت التطبيق من قائمة المتصفح (Add to Home Screen)');
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
}

// ============================================================================
// 10.5 OFFICIAL KICK OAUTH 2.1 (PKCE) + USER PROFILE + PUBLIC CHAT API
// ============================================================================
const KICK_CLIENT_ID_FALLBACK = '01M8PJFEV9H14ERHKDV3TPSNVY';
const KICK_REDIRECT_URI = 'https://markbrabos010-lab.github.io/QORT-iq/';
const KICK_AUTH_KEY = 'qort_pro_kick_oauth_v1';
const KICK_PKCE_KEY = 'qort_pro_kick_pkce_v1';

let kickAuth = null;
try {
  kickAuth = JSON.parse(localStorage.getItem(KICK_AUTH_KEY) || 'null');
} catch (_) {
  kickAuth = null;
}

function saveKickAuth() {
  if (kickAuth) {
    localStorage.setItem(KICK_AUTH_KEY, JSON.stringify(kickAuth));
  } else {
    localStorage.removeItem(KICK_AUTH_KEY);
  }
}

function base64UrlEncode(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createPkceChallengePair() {
  const verifierBytes = new Uint8Array(64);
  crypto.getRandomValues(verifierBytes);
  const codeVerifier = base64UrlEncode(verifierBytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
  const codeChallenge = base64UrlEncode(digest);
  return { codeVerifier, codeChallenge };
}

function generateRandomState() {
  const stateBytes = new Uint8Array(24);
  crypto.getRandomValues(stateBytes);
  return base64UrlEncode(stateBytes);
}

async function loginWithKick() {
  try {
    setBusy(true, '🟢 جاري التوجيه إلى صفحة تسجيل دخول Kick...');
    let clientId = KICK_CLIENT_ID_FALLBACK;
    try {
      const cfgRes = await fetch(`${WORKER_PROXY}/kick/config`);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg?.client_id) clientId = cfg.client_id;
      }
    } catch (_) {}

    const { codeVerifier, codeChallenge } = await createPkceChallengePair();
    const state = generateRandomState();
    const pkcePayload = JSON.stringify({
      code_verifier: codeVerifier,
      state,
      return_channel: slots[activeSlotIndex]?.slug || activeChatSlug || '',
      return_room: currentRoom || 'home',
      ts: Date.now()
    });

    try { sessionStorage.setItem(KICK_PKCE_KEY, pkcePayload); } catch (_) {}
    try { localStorage.setItem(KICK_PKCE_KEY, pkcePayload); } catch (_) {}

    const authUrl = new URL('https://id.kick.com/oauth/authorize');
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', KICK_REDIRECT_URI);
    authUrl.searchParams.set('scope', 'user:read chat:write');
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('state', state);

    window.location.href = authUrl.toString();
  } catch (err) {
    setBusy(false);
    showToast('⚠️ تعذر بدء تسجيل الدخول عبر Kick: ' + (err?.message || ''));
  }
}

async function refreshKickAccessToken() {
  if (!kickAuth?.refresh_token) return false;
  try {
    const res = await fetch(`${WORKER_PROXY}/kick/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: kickAuth.refresh_token })
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data?.access_token) return false;
    kickAuth.access_token = data.access_token;
    if (data.refresh_token) kickAuth.refresh_token = data.refresh_token;
    kickAuth.expires_at = Date.now() + ((Number(data.expires_in) || 3600) * 1000);
    saveKickAuth();
    return true;
  } catch (_) {
    return false;
  }
}

async function kickAuthedFetch(path, options = {}, allowRetry = true) {
  if (!kickAuth?.access_token) {
    throw new Error('Not authenticated with Kick');
  }
  if (kickAuth.expires_at && Date.now() > kickAuth.expires_at - 60000) {
    await refreshKickAccessToken();
  }
  const headers = Object.assign({}, options.headers || {}, {
    Authorization: `Bearer ${kickAuth.access_token}`
  });
  let res = await fetch(`${WORKER_PROXY}${path}`, Object.assign({}, options, { headers }));
  if (res.status === 401 && allowRetry && kickAuth.refresh_token) {
    const refreshed = await refreshKickAccessToken();
    if (refreshed) {
      headers.Authorization = `Bearer ${kickAuth.access_token}`;
      res = await fetch(`${WORKER_PROXY}${path}`, Object.assign({}, options, { headers }));
    }
  }
  return res;
}

async function refreshKickUserProfile(manual = false) {
  if (!kickAuth?.access_token) return;
  try {
    const res = await kickAuthedFetch('/kick/me', { method: 'GET' });
    if (!res.ok) {
      if (manual) showToast('⚠️ تعذر تحديث بيانات حساب Kick');
      return;
    }
    const payload = await res.json();
    const u = Array.isArray(payload?.data) ? payload.data[0] : (payload?.data || payload);
    if (!u) return;

    const kickName = u.name || u.username || 'Kick User';
    const kickPic = u.profile_picture || u.profile_pic || '';
    const kickId = u.user_id || u.id || '';

    kickAuth.user = {
      user_id: kickId,
      name: kickName,
      profile_picture: kickPic,
      email: u.email || ''
    };
    saveKickAuth();

    // Sync local profile display with real Kick account
    userProfile.name = kickName;
    userProfile.kickUser = extractSlug(kickName) || kickName;
    if (kickPic) {
      userProfile.avatarUrl = kickPic;
      userProfile.presetIcon = '';
    }
    localStorage.setItem(LS_KEYS.PROFILE, JSON.stringify(userProfile));

    renderProfileUI();
    renderKickAuthUI();
    if (manual) showToast(`✅ تم تحديث حساب Kick (@${kickName})`);
  } catch (err) {
    if (manual) showToast('⚠️ خطأ في الاتصال بحساب Kick');
  }
}

function logoutKick() {
  kickAuth = null;
  saveKickAuth();
  renderKickAuthUI();
  renderProfileUI();
  showToast('🚪 تم تسجيل الخروج من حساب Kick');
}

function updateChatComposerTarget() {
  const targetEl = document.getElementById('chatComposerTarget');
  const slug = activeChatSlug || slots[activeSlotIndex]?.slug || '';
  if (targetEl) {
    targetEl.textContent = slug ? `→ #${slug}` : '';
  }
}

function renderKickAuthUI() {
  const isConnected = Boolean(kickAuth?.access_token);
  const user = kickAuth?.user || {};

  // Topbar dot
  const dot = document.getElementById('headerKickDot');
  if (dot) dot.style.display = isConnected ? 'inline-block' : 'none';

  // Settings -> Account OAuth card
  const card = document.getElementById('kickOAuthCard');
  const avEl = document.getElementById('kickOAuthAvatar');
  const titleEl = document.getElementById('kickOAuthTitle');
  const badgeEl = document.getElementById('kickOAuthStatusBadge');
  const descEl = document.getElementById('kickOAuthDesc');
  const actionsEl = document.getElementById('kickOAuthActions');

  if (card && titleEl && badgeEl && descEl && actionsEl) {
    card.classList.toggle('connected', isConnected);
    if (isConnected) {
      const displayName = user.name || userProfile.kickUser || 'مستخدم Kick';
      titleEl.textContent = displayName;
      badgeEl.textContent = '✅ متصل رسمياً';
      descEl.textContent = `معرّف الحساب: ${user.user_id || 'Active'} • الصلاحيات: قراءة الحساب + إرسال الشات`;
      if (user.profile_picture) {
        avEl.innerHTML = `<img src="${user.profile_picture}" alt="${displayName}">`;
      } else {
        avEl.textContent = (displayName[0] || 'K').toUpperCase();
      }
      actionsEl.innerHTML = `
        <button type="button" class="btn ghost sm" onclick="refreshKickUserProfile(true)">🔄 تحديث الحساب</button>
        <button type="button" class="btn ghost sm" style="color:var(--danger);border-color:rgba(255,77,90,.35);" onclick="logoutKick()">🚪 تسجيل الخروج</button>
      `;
    } else {
      titleEl.textContent = 'ربط حساب Kick الرسمي';
      badgeEl.textContent = 'غير متصل';
      avEl.textContent = 'K';
      descEl.textContent = 'سجّل الدخول بحسابك الرسمي على Kick لعرض صورتك واسمك الحقيقي وإرسال الرسائل مباشرة في الشات.';
      actionsEl.innerHTML = `
        <button type="button" class="kick-login-btn" onclick="loginWithKick()">🟢 تسجيل الدخول بحساب Kick</button>
      `;
    }
  }

  // Live Room Chat Composer
  const loggedOutView = document.getElementById('kickChatLoggedOutView');
  const loggedInView = document.getElementById('kickChatLoggedInView');
  if (loggedOutView && loggedInView) {
    loggedOutView.style.display = isConnected ? 'none' : 'flex';
    loggedInView.style.display = isConnected ? 'flex' : 'none';
    if (isConnected) {
      const uName = user.name || userProfile.kickUser || 'kick';
      document.getElementById('chatComposerUser').textContent = `@${uName}`;
      if (user.profile_picture) {
        document.getElementById('chatComposerAvatar').src = user.profile_picture;
      }
      updateChatComposerTarget();
    }
  }
}

function insertChatEmoji(emoji) {
  const inp = document.getElementById('kickChatInput');
  if (!inp) return;
  inp.value = (inp.value ? inp.value + ' ' : '') + emoji + ' ';
  inp.focus();
}

async function resolveBroadcasterUserId(slug) {
  const cached = channelMetaCache[slug];
  if (cached?.broadcaster_user_id) return Number(cached.broadcaster_user_id);
  if (cached?.user_id) return Number(cached.user_id);
  if (cached?.user?.id) return Number(cached.user.id);

  // 1) Try official Public API v1 via Worker
  try {
    const headers = { Accept: 'application/json' };
    if (kickAuth?.access_token) {
      headers.Authorization = `Bearer ${kickAuth.access_token}`;
    }
    const res = await fetch(`${WORKER_PROXY}/kick/channel?slug=${encodeURIComponent(slug)}`, { headers });
    if (res.ok) {
      const json = await res.json();
      const ch = Array.isArray(json?.data) ? json.data[0] : (json?.data || json);
      const bId = ch?.broadcaster_user_id || ch?.user_id;
      if (bId) {
        channelMetaCache[slug] = Object.assign({}, channelMetaCache[slug] || {}, { broadcaster_user_id: Number(bId) });
        return Number(bId);
      }
    }
  } catch (_) {}

  // 2) Fallback to v2 channel metadata
  try {
    const v2 = await fetchKickChannel(slug);
    const bId = v2?.user_id || v2?.user?.id;
    if (bId) return Number(bId);
  } catch (_) {}

  return null;
}

async function sendKickChatMessage() {
  if (!kickAuth?.access_token) {
    showToast('⚠️ سجّل الدخول بحساب Kick أولاً');
    return;
  }
  const input = document.getElementById('kickChatInput');
  const sendBtn = document.getElementById('kickChatSendBtn');
  const content = (input?.value || '').trim();
  if (!content) return;

  const slug = activeChatSlug || slots[activeSlotIndex]?.slug || '';
  if (!slug) {
    showToast('⚠️ افتح بث قناة أولاً لإرسال رسالة في شاتها');
    return;
  }

  sendBtn.disabled = true;
  try {
    const broadcasterId = await resolveBroadcasterUserId(slug);
    if (!broadcasterId) {
      showToast(`⚠️ تعذر العثور على معرّف قناة @${slug}`);
      return;
    }

    const res = await kickAuthedFetch('/kick/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content,
        type: 'user',
        broadcaster_user_id: broadcasterId
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.message || data?.error || `HTTP ${res.status}`;
      showToast(`⚠️ تعذر الإرسال: ${errMsg}`);
      return;
    }

    const myUserName = kickAuth?.user?.name || userProfile.kickUser || 'أنا';
    const optimisticId = 'local_' + Date.now();
    appendSideChatMessage(slug, myUserName, { color: '#53fc18', badges: [] }, content, optimisticId);
    slots.forEach((s, i) => {
      if (s.slug === slug) {
        appendFloatingChatMessage(i, myUserName, { color: '#53fc18', badges: [] }, content, optimisticId);
      }
    });

    input.value = '';
    input.focus();
    showToast(`✅ أُرسلت رسالتك إلى @${slug}`);
  } catch (err) {
    showToast('⚠️ خطأ أثناء إرسال الرسالة: ' + (err?.message || ''));
  } finally {
    sendBtn.disabled = false;
  }
}

async function handleKickOAuthCallback() {
  const params = new URLSearchParams(window.location.search);
  const oauthError = params.get('error');
  const oauthCode = params.get('code');
  const returnedState = params.get('state');

  if (!oauthError && !oauthCode) return false;

  // Clean URL query params immediately
  try {
    window.history.replaceState({ room: currentRoom }, '', window.location.pathname + (window.location.hash || '#home'));
  } catch (_) {}

  if (oauthError) {
    const desc = params.get('error_description') || oauthError;
    showToast(`⚠️ تم إلغاء تسجيل الدخول من Kick: ${desc}`);
    return false;
  }

  let pkceRaw = null;
  try { pkceRaw = sessionStorage.getItem(KICK_PKCE_KEY); } catch (_) {}
  if (!pkceRaw) {
    try { pkceRaw = localStorage.getItem(KICK_PKCE_KEY); } catch (_) {}
  }
  try { sessionStorage.removeItem(KICK_PKCE_KEY); } catch (_) {}
  try { localStorage.removeItem(KICK_PKCE_KEY); } catch (_) {}

  if (!pkceRaw) {
    showToast('⚠️ انتهت جلسة تسجيل الدخول، حاول مرة أخرى');
    return false;
  }

  const pkce = JSON.parse(pkceRaw);
  if (pkce.state && returnedState && pkce.state !== returnedState) {
    showToast('⚠️ فشل التحقق الأمني (State mismatch)');
    return false;
  }

  try {
    setBusy(true, '🟢 جاري إكمال ربط حساب Kick...');
    const tokenRes = await fetch(`${WORKER_PROXY}/kick/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: oauthCode,
        code_verifier: pkce.code_verifier,
        redirect_uri: KICK_REDIRECT_URI
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData?.access_token) {
      setBusy(false);
      showToast('⚠️ فشل الحصول على رمز الدخول من Kick: ' + (tokenData?.error_description || tokenData?.error || tokenRes.status));
      return false;
    }

    kickAuth = {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || '',
      expires_at: Date.now() + ((Number(tokenData.expires_in) || 3600) * 1000),
      scope: tokenData.scope || 'user:read chat:write',
      user: {}
    };
    saveKickAuth();

    await refreshKickUserProfile(false);
    setBusy(false);
    showToast(`🎉 أهلاً بك! تم ربط حساب Kick بنجاح`);

    if (pkce.return_channel) {
      playChannelInActiveSlot(pkce.return_channel);
      return true;
    } else if (pkce.return_room && pkce.return_room !== 'home') {
      switchRoom(pkce.return_room);
    }
    return true;
  } catch (err) {
    setBusy(false);
    showToast('⚠️ خطأ أثناء إكمال تسجيل الدخول: ' + (err?.message || ''));
    return false;
  }
}

// ============================================================================
// 11. INITIAL BOOT
// ============================================================================
if (prefs.defaultMode) {
  globalStreamMode = prefs.defaultMode;
  const modeBtn = document.getElementById('globalStreamModeBtn');
  if (modeBtn) {
    modeBtn.textContent = globalStreamMode === 'hls' ? '⚡ بث مباشر (HLS)' : '🎬 مشغل Kick (Embed)';
  }
  const defSel = document.getElementById('settingsDefaultEngine');
  if (defSel) defSel.value = globalStreamMode;
}
buildVideoGridDOM();
setLanguage(prefs.lang);
setTheme(prefs.theme);
if (prefs.oled) toggleOled();
if (prefs.stickyMobile) document.body.classList.add('sticky-mobile');
renderProfileUI();
renderHistoryBar();
renderSquads();
renderHotkeysUI();
refreshAllStatuses(false);
setInterval(() => refreshAllStatuses(false), 60000);

renderKickAuthUI();
const initParam = new URLSearchParams(location.search).get('channel');
handleKickOAuthCallback().then(handledChannel => {
  if (!handledChannel) {
    if (initParam) {
      playChannelInActiveSlot(initParam);
    } else {
      restoreLiveSessionState();
    }
  }
});
