/* =========================================================
   QORT Pro — Modular Application Logic (app.js)
   Features:
   - Kick HLS 1080p60 & Official Embed Multi-View (1/2/Spotlight/4)
   - Smart Bandwidth Saver (1080p60 Main, 480p Secondary Slots)
   - HLS Live DVR Time-Shift & Direct Buffer Clipping (No Screen Share)
   - Screen Recorder, Moment Markers, Auto-Clip Ring Buffer & Montage Studio
   - Picture-in-Picture (PiP), Screen Wake Lock, Auto-DJ & Stream Sync
   - Google Identity Services (GIS) Sign-In + Local Profile
   - Full Bilingual UI (Arabic RTL / English LTR)
   - Live Discovery Categories & Kick Channel Status Checker
   - IndexedDB Clip Storage, Themes/OLED, Hotkeys, Backup & PWA
   ========================================================= */

const DEFAULT_GOOGLE_CLIENT_ID = "65037546714-2rn219roir3v692q4c8bms2to36ctudq.apps.googleusercontent.com";

const STORAGE_KEYS = {
  FAVORITES: "qort_pro_favorites_v2",
  GROUPS: "qort_pro_groups_v2",
  HISTORY: "qort_pro_history_v2",
  PROFILE: "qort_pro_profile_v2",
  GOOGLE_USER: "qort_pro_google_user_v1",
  GOOGLE_CID: "qort_pro_google_cid_v1",
  STATS: "qort_pro_stats_v2",
  SETTINGS: "qort_pro_settings_v2",
  KEYBINDS: "qort_pro_keybinds_v2"
};

const DEFAULT_TOP_CREATORS = [
  "sxb", "drb7h", "shongxbong", "aboflah", "maherco",
  "banderitax", "xqc", "adinross", "trainwreckstv", "westcol",
  "n3on", "sam", "abod", "m7md", "raed"
];

const DEFAULT_KEYBINDS = {
  toggleChat: { labelAr: "إظهار / إخفاء الدردشة", labelEn: "Toggle Chat", code: "KeyC" },
  toggleTheater: { labelAr: "وضع المسرح الكامل", labelEn: "Toggle Theater Mode", code: "KeyT" },
  directClip: { labelAr: "قص فوري من البث (DVR)", labelEn: "Instant Direct HLS Clip", code: "KeyX" },
  addMarker: { labelAr: "إضافة علامة لحظة", labelEn: "Add Moment Marker", code: "KeyM" },
  togglePiP: { labelAr: "تشغيل النافذة العائمة (PiP)", labelEn: "Toggle Picture-in-Picture", code: "KeyP" },
  layout1: { labelAr: "تخطيط شاشة واحدة", labelEn: "1-Screen Layout", code: "Digit1" },
  layout2: { labelAr: "تخطيط شاشتين", labelEn: "2-Screen Layout", code: "Digit2" },
  layout4: { labelAr: "تخطيط 4 شاشات", labelEn: "4-Screen Layout", code: "Digit4" }
};

/* =========================================================
   I18N TRANSLATIONS (ARABIC RTL / ENGLISH LTR)
   ========================================================= */
const I18N = {
  ar: {
    nav_home: "🏠 الرئيسية",
    nav_live: "📺 البث المباشر",
    nav_favorites: "❤️ المفضلة",
    nav_clips: "🎞️ الكليبات",
    nav_settings: "⚙️ الإعدادات",
    nav_settings_plain: "الإعدادات",
    dock_home: "الرئيسية",
    dock_live: "البث المباشر",
    dock_favorites: "المفضلة",
    dock_clips: "الكليبات",
    dock_settings: "الإعدادات",
    search_placeholder: "ابحث عن ستريمر أو رابط Kick...",
    install_app: "📲 تثبيت",
    install_app_full: "📲 تثبيت التطبيق",
    status_ready: "جاهز",
    status_rec: "يسجل...",
    status_auto: "Auto-Clip",
    my_account: "حسابي",
    hero_subtitle: "تصفح البثوث الحية بجودة 1080p60 مباشرة أو انتقل لغرفة المشاهدة المتعددة",
    enter_live_room: "📺 دخول غرفة البث",
    refresh_streams: "🔄 تحديث البثوث",
    recently_watched: "🕒 شاهدت مؤخراً:",
    live_now_title: "🔥 بثوث مباشرة الآن",
    auto_refresh_note: "تحديث تلقائي كل دقيقة",
    discover_title: "🧭 اكتشف البثوث الرائجة والأقسام",
    refresh_discover: "🔄 تحديث الاكتشاف",
    cat_all: "🔥 الكل",
    cat_chatting: "💬 سوالف (Just Chatting)",
    cat_irl: "🌍 حياة واقعية (IRL)",
    cat_games: "🎮 ألعاب (Games)",
    cat_sports: "⚽ رياضة وبطولات",
    top_creators_title: "🌟 أشهر صُنّاع المحتوى على Kick",
    manage_favorites: "إدارة المفضلة ←",
    add_channel_placeholder: "أضف قناة للشاشة النشطة...",
    btn_play: "▶ تشغيل",
    btn_add_fav: "＋ مفضلة",
    layout_1: "1 شاشة",
    layout_2: "2 شاشات",
    layout_spotlight: "تركيز",
    layout_4: "4 شاشات",
    btn_smart_bw: "📶 توفير ذكي",
    btn_pip: "🖼️ نافذة عائمة",
    btn_wakelock: "☀️ منع القفل",
    btn_hide_chat: "💬 إخفاء الشات",
    btn_show_chat: "💬 إظهار الشات",
    btn_theater: "🖥️ مسرح",
    btn_direct_clip: "⚡ قص فوري (DVR)",
    btn_record: "● تسجيل",
    btn_stop_record: "⏹ إيقاف",
    btn_marker: "🚩 لحظة",
    btn_save_autoclip: "✂️ حفظ اللقطة",
    btn_upload: "⬆ رفع",
    btn_go_live: "🔴 العودة للمباشر",
    btn_clip_buffer: "✂️ قص من البث",
    no_channel_selected: "لم يتم اختيار قناة بعد — اختر ستريمر من الرئيسية أو اكتب اسمه بالأعلى",
    btn_sync_streams: "⏱️ مزامنة البثوث",
    sync_title: "⏱️ مُزامِن البثوث:",
    btn_sync_all: "🔄 تحديث الكل معاً",
    chat_header: "💬 الدردشة",
    chat_empty: "سيظهر شات القناة النشطة هنا تلقائياً",
    quick_squads: "📁 مجموعات سريعة:",
    squads_title: "📁 مجموعات التشغيل المتعدد (Squads)",
    btn_new_squad: "＋ إنشاء مجموعة جديدة",
    fav_streamers_title: "❤️ الستريمرز المفضلون",
    fav_add_placeholder: "اسم الستريمر لإضافته...",
    btn_add: "＋ إضافة",
    btn_refresh: "🔄 تحديث",
    clips_studio_title: "🎞️ استوديو ومكتبة الكليبات",
    btn_montage: "🎬 صانع المونتاج",
    btn_upload_video: "⬆ رفع فيديو",
    clips_filter_placeholder: "🔍 تصفية بالاسم أو الستريمر...",
    stab_account: "👤 الحساب وتسجيل الدخول",
    stab_stats: "📊 الإحصائيات والنشاط",
    stab_appearance: "🎨 المظهر واللغة والبث",
    stab_hotkeys: "⌨️ الاختصارات والنسخ",
    account_panel_title: "👤 الحساب وتسجيل الدخول بحساب Google",
    google_signin_title: "تسجيل الدخول السريع عبر Google",
    google_signin_desc: "اربط حسابك في Google لعرض اسمك وصورتك الرسمية تلقائياً في QORT Pro",
    btn_google_signout: "🚪 تسجيل الخروج",
    google_cid_summary: "🔑 إعدادات مفتاح Google Client ID (مُفعّل وجاهز)",
    btn_update_cid: "تحديث المفتاح",
    lbl_display_name: "الاسم المعروض في التطبيق",
    lbl_kick_user: "اسم حسابك على Kick (اختياري)",
    lbl_bio: "نبذة قصيرة",
    lbl_avatar_url: "رابط صورة رمزية مخصصة (اختياري)",
    lbl_preset_icon: "أو اختر أيقونة سريعة للحساب:",
    first_letter: "أول حرف",
    btn_save_profile: "💾 حفظ بيانات الحساب",
    stats_title: "📊 إحصائيات المشاهدة والكليبات",
    btn_reset_stats: "🗑️ تصفير الإحصائيات",
    stat_watch_lbl: "إجمالي وقت المشاهدة",
    stat_clips_lbl: "الكليبات المحفوظة",
    stat_dur_lbl: "مدة الكليبات الكلية",
    top_3_watched: "🏆 أكثر 3 ستريمرز مشاهدة",
    appearance_title: "🎨 المظهر واللغة وإعدادات المشغل",
    set_lang_title: "🌐 لغة الواجهة واتجاه العرض (RTL / LTR)",
    set_lang_desc: "التبديل الفوري بين اللغة العربية (من اليمين لليسار) والإنجليزية (من اليسار لليمين)",
    set_theme_title: "لون الواجهة الأساسي ووضع OLED",
    set_theme_desc: "اختر لون التمييز أو فعّل السواد الكامل لشاشات OLED",
    set_smart_bw_title: "📶 توفير الباندويث الذكي لتعدد الشاشات",
    set_smart_bw_desc: "يبقي الشاشة الرئيسية على 1080p60 ويخفض الشاشات الجانبية تلقائياً إلى 480p لتخفيف استهلاك الإنترنت",
    enabled_badge: "✅ مفعّل",
    disabled_badge: "⏸ متوقف",
    set_engine_title: "محرك البث الافتراضي",
    set_engine_desc: "البث المباشر (HLS) يدعم 1080p60 بدون إعلانات، و Embed هو مشغل Kick الرسمي",
    set_autoclip_title: "مدة حفظ Auto-Clip التلقائية",
    set_autoclip_desc: "عدد الثواني التي يتم حفظها عند الضغط على زر حفظ اللقطة",
    set_notif_title: "إشعارات البث المباشر للمفضلة",
    set_notif_desc: "تنبيه فوري عندما يبدأ أحد الستريمرز المفضلين البث",
    btn_enable_notif: "🔔 تفعيل الإشعارات",
    set_sticky_title: "تثبيت المشغل أعلى الشاشة (للجوال والتابلت العمودي)",
    set_sticky_desc: "يبقي الفيديو ظاهراً أثناء قراءة الدردشة في الوضع العمودي",
    btn_enable_sticky: "📌 تفعيل التثبيت",
    set_pwa_title: "📲 تثبيت QORT Pro كتطبيق (PWA)",
    set_pwa_desc: "ثبّت المنصة على شاشة جهازك للوصول السريع والعمل أوفلاين",
    backup_title: "💾 النسخ الاحتياطي للبيانات",
    btn_export: "⬇ تصدير ملف JSON",
    btn_import: "⬆ استيراد ملف",
    backup_desc: "احفظ قائمة المفضلة، مجموعات التشغيل، بيانات حسابك، واختصارات لوحة المفاتيح في ملف واحد.",
    hotkeys_title: "⌨️ اختصارات لوحة المفاتيح",
    btn_reset_keys: "↺ استعادة الافتراضي",
    mini_open: "← فتح",
    editor_title: "✂️ استوديو الكليبات والتصدير",
    btn_set_start: "[ بداية",
    btn_set_end: "نهاية ]",
    btn_grab_png: "📸 صورة PNG",
    lbl_aspect: "📐 مقاس التصدير:",
    lbl_speed: "⚡ السرعة:",
    lbl_start: "البداية",
    lbl_end: "النهاية",
    clip_name_placeholder: "اسم الكليب (اختياري)",
    lbl_watermark: "علامة QORT المائية",
    btn_preview: "▶ معاينة",
    btn_save_lib: "💾 حفظ في المكتبة",
    btn_download: "⬇ تحميل",
    montage_title: "🎬 صانع المونتاج — دمج عدة كليبات في فيديو واحد",
    montage_step1: "1️⃣ اختر الكليبات من مكتبتك",
    montage_step2: "2️⃣ ترتيب المونتاج",
    montage_title_placeholder: "عنوان المونتاج",
    btn_build_montage: "✨ دمج وحفظ المونتاج",
    btn_download_clip: "⬇ تحميل الكليب",
    btn_share: "📤 مشاركة",
    btn_rename: "✏️ إعادة تسمية",
    btn_close: "إغلاق",
    busy_default: "جاري المعالجة..."
  },
  en: {
    nav_home: "🏠 Home",
    nav_live: "📺 Live Stage",
    nav_favorites: "❤️ Favorites",
    nav_clips: "🎞️ Clips",
    nav_settings: "⚙️ Settings",
    nav_settings_plain: "Settings",
    dock_home: "Home",
    dock_live: "Live",
    dock_favorites: "Favorites",
    dock_clips: "Clips",
    dock_settings: "Settings",
    search_placeholder: "Search streamer or paste Kick URL...",
    install_app: "📲 Install",
    install_app_full: "📲 Install App",
    status_ready: "Ready",
    status_rec: "REC...",
    status_auto: "Auto-Clip",
    my_account: "Account",
    hero_subtitle: "Watch live Kick streams in 1080p60 or jump into the Multi-View Studio",
    enter_live_room: "📺 Enter Live Room",
    refresh_streams: "🔄 Refresh Streams",
    recently_watched: "🕒 Recently Watched:",
    live_now_title: "🔥 Live Right Now",
    auto_refresh_note: "Auto-updates every minute",
    discover_title: "🧭 Discover Trending Streams & Categories",
    refresh_discover: "🔄 Refresh Discovery",
    cat_all: "🔥 All",
    cat_chatting: "💬 Just Chatting",
    cat_irl: "🌍 IRL",
    cat_games: "🎮 Games",
    cat_sports: "⚽ Sports",
    top_creators_title: "🌟 Top Creators on Kick",
    manage_favorites: "Manage Favorites →",
    add_channel_placeholder: "Add channel to active slot...",
    btn_play: "▶ Play",
    btn_add_fav: "＋ Favorite",
    layout_1: "1 Screen",
    layout_2: "2 Screens",
    layout_spotlight: "Spotlight",
    layout_4: "4 Screens",
    btn_smart_bw: "📶 Smart Saver",
    btn_pip: "🖼️ PiP Window",
    btn_wakelock: "☀️ Wake Lock",
    btn_hide_chat: "💬 Hide Chat",
    btn_show_chat: "💬 Show Chat",
    btn_theater: "🖥️ Theater",
    btn_direct_clip: "⚡ Instant DVR Clip",
    btn_record: "● Record",
    btn_stop_record: "⏹ Stop",
    btn_marker: "🚩 Marker",
    btn_save_autoclip: "✂️ Save Clip",
    btn_upload: "⬆ Upload",
    btn_go_live: "🔴 Back to Live",
    btn_clip_buffer: "✂️ Clip Stream",
    no_channel_selected: "No channel selected yet — pick a streamer from Home or type a name above",
    btn_sync_streams: "⏱️ Sync Streams",
    sync_title: "⏱️ Stream Sync:",
    btn_sync_all: "🔄 Reload All Together",
    chat_header: "💬 Stream Chat",
    chat_empty: "Active channel chat will appear here automatically",
    quick_squads: "📁 Quick Squads:",
    squads_title: "📁 Multi-Stream Squads",
    btn_new_squad: "＋ Create New Squad",
    fav_streamers_title: "❤️ Favorite Streamers",
    fav_add_placeholder: "Streamer username to add...",
    btn_add: "＋ Add",
    btn_refresh: "🔄 Refresh",
    clips_studio_title: "🎞️ Clips & Montage Studio",
    btn_montage: "🎬 Montage Maker",
    btn_upload_video: "⬆ Upload Video",
    clips_filter_placeholder: "🔍 Filter by title or streamer...",
    stab_account: "👤 Account & Google Sign-In",
    stab_stats: "📊 Watch Stats & Activity",
    stab_appearance: "🎨 Theme, Language & Player",
    stab_hotkeys: "⌨️ Hotkeys & Backup",
    account_panel_title: "👤 Account & Google Sign-In",
    google_signin_title: "Quick Sign-In with Google",
    google_signin_desc: "Connect your Google account to sync your display name and official avatar in QORT Pro",
    btn_google_signout: "🚪 Sign Out",
    google_cid_summary: "🔑 Google Client ID Configuration (Active & Ready)",
    btn_update_cid: "Update Client ID",
    lbl_display_name: "Display Name",
    lbl_kick_user: "Your Kick Username (Optional)",
    lbl_bio: "Short Bio",
    lbl_avatar_url: "Custom Avatar URL (Optional)",
    lbl_preset_icon: "Or choose a quick preset icon:",
    first_letter: "Initials",
    btn_save_profile: "💾 Save Profile",
    stats_title: "📊 Watch Time & Clips Analytics",
    btn_reset_stats: "🗑️ Reset Stats",
    stat_watch_lbl: "Total Watch Time",
    stat_clips_lbl: "Saved Clips",
    stat_dur_lbl: "Total Clips Duration",
    top_3_watched: "🏆 Top 3 Most Watched Streamers",
    appearance_title: "🎨 Appearance, Language & Player Settings",
    set_lang_title: "🌐 Interface Language & Direction (RTL / LTR)",
    set_lang_desc: "Instantly switch between Arabic (Right-to-Left) and English (Left-to-Right)",
    set_theme_title: "Accent Color & OLED Mode",
    set_theme_desc: "Choose your primary accent color or enable true black OLED mode",
    set_smart_bw_title: "📶 Smart Multi-View Bandwidth Saver",
    set_smart_bw_desc: "Keeps main slot at 1080p60 while capping secondary slots to 480p to save data",
    enabled_badge: "✅ Enabled",
    disabled_badge: "⏸ Disabled",
    set_engine_title: "Default Stream Engine",
    set_engine_desc: "Direct HLS supports 1080p60 & DVR time-shift; Embed uses Kick's official player",
    set_autoclip_title: "Auto-Clip Buffer Duration",
    set_autoclip_desc: "Seconds saved when pressing Save Clip",
    set_notif_title: "Live Notifications for Favorites",
    set_notif_desc: "Get notified immediately when a favorite streamer goes live",
    btn_enable_notif: "🔔 Enable Notifications",
    set_sticky_title: "Sticky Video Player on Mobile Portrait",
    set_sticky_desc: "Keeps the stream pinned at the top while scrolling chat",
    btn_enable_sticky: "📌 Enable Sticky Player",
    set_pwa_title: "📲 Install QORT Pro as App (PWA)",
    set_pwa_desc: "Install on your home screen for quick launch and offline clips access",
    backup_title: "💾 Data Backup & Restore",
    btn_export: "⬇ Export JSON Backup",
    btn_import: "⬆ Import Backup",
    backup_desc: "Save your favorites, squads, profile settings, and hotkeys in a single JSON file.",
    hotkeys_title: "⌨️ Keyboard Shortcuts",
    btn_reset_keys: "↺ Restore Defaults",
    mini_open: "Open →",
    editor_title: "✂️ Clip Trimmer & Social Exporter",
    btn_set_start: "[ Set Start",
    btn_set_end: "Set End ]",
    btn_grab_png: "📸 Grab PNG",
    lbl_aspect: "📐 Aspect Ratio:",
    lbl_speed: "⚡ Speed:",
    lbl_start: "Start",
    lbl_end: "End",
    clip_name_placeholder: "Clip title (optional)",
    lbl_watermark: "QORT Watermark",
    btn_preview: "▶ Preview",
    btn_save_lib: "💾 Save to Library",
    btn_download: "⬇ Download",
    montage_title: "🎬 Montage Maker — Merge Multiple Clips",
    montage_step1: "1️⃣ Pick Clips from Library",
    montage_step2: "2️⃣ Montage Timeline",
    montage_title_placeholder: "Montage title",
    btn_build_montage: "✨ Merge & Save Montage",
    btn_download_clip: "⬇ Download Clip",
    btn_share: "📤 Share",
    btn_rename: "✏️ Rename",
    btn_close: "Close",
    busy_default: "Processing..."
  }
};

/* =========================================================
   APPLICATION STATE
   ========================================================= */
const state = {
  lang: "ar",
  room: "home",
  layout: 1,
  activeSlot: 0,
  slots: [
    { channel: "", mode: "hls", hlsInstance: null, playbackUrl: "", muted: false, quality: -1, levels: [], dvrBufferChunks: [], dvrRecorder: null },
    { channel: "", mode: "hls", hlsInstance: null, playbackUrl: "", muted: true, quality: -1, levels: [], dvrBufferChunks: [], dvrRecorder: null },
    { channel: "", mode: "hls", hlsInstance: null, playbackUrl: "", muted: true, quality: -1, levels: [], dvrBufferChunks: [], dvrRecorder: null },
    { channel: "", mode: "hls", hlsInstance: null, playbackUrl: "", muted: true, quality: -1, levels: [], dvrBufferChunks: [], dvrRecorder: null }
  ],
  defaultStreamMode: "hls",
  smartBandwidth: true,
  chatVisible: true,
  activeChatChannel: "",
  splitChatChannels: [],
  favorites: [],
  groups: [],
  history: [],
  channelCache: {},
  discoveryStreams: [],
  discoveryCategory: "all",
  profile: {
    displayName: "مشاهد QORT",
    kickUser: "",
    bio: "جاهز لمتابعة البثوث بأعلى جودة 1080p60",
    avatarUrl: "",
    presetIcon: ""
  },
  googleUser: null,
  googleClientId: DEFAULT_GOOGLE_CLIENT_ID,
  stats: {
    totalSeconds: 0,
    byChannel: {}
  },
  settings: {
    theme: "green",
    oled: false,
    autoClipSec: 30,
    notifications: false,
    stickyMobile: false,
    chatWidth: 350
  },
  keybinds: JSON.parse(JSON.stringify(DEFAULT_KEYBINDS)),
  listeningHotkey: null,

  // Recording & Auto-Clip
  isRecording: false,
  mediaRecorder: null,
  recordedChunks: [],
  recordStream: null,
  recordStartTime: 0,
  markers: [],

  isAutoClipOn: false,
  autoClipRecorder: null,
  autoClipStream: null,
  autoClipChunks: [],

  // Auto-DJ & WakeLock
  autoDjTimer: null,
  wakeLock: null,

  // IndexedDB & Modals
  db: null,
  clips: [],
  editorBlob: null,
  editorDuration: 0,
  editorChannel: "",
  viewedClip: null,
  montageList: [],
  deferredPwaPrompt: null
};

/* =========================================================
   UTILITIES & TOASTS
   ========================================================= */
function t(key) {
  const dict = I18N[state.lang] || I18N.ar;
  return dict[key] || I18N.ar[key] || key;
}

function showToast(msg, isErr = false) {
  const wrap = document.getElementById("toasts");
  if (!wrap) return;
  const el = document.createElement("div");
  el.className = "toast" + (isErr ? " err" : "");
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    el.style.transition = "0.25s";
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function setBusy(show, text = "") {
  const el = document.getElementById("busy");
  const txt = document.getElementById("busyText");
  if (!el) return;
  if (txt) txt.textContent = text || t("busy_default");
  el.classList.toggle("show", !!show);
}

function formatSec(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function sanitizeSlug(raw) {
  if (!raw) return "";
  let s = String(raw).trim();
  s = s.replace(/^https?:\/\/(www\.)?kick\.com\//i, "");
  s = s.split(/[/?#]/)[0].trim().toLowerCase();
  return s.replace(/[^a-z0-9_-]/g, "");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* =========================================================
   PERSISTENCE (LOCALSTORAGE + INDEXEDDB)
   ========================================================= */
function loadSavedState() {
  try {
    const fav = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || "null");
    state.favorites = Array.isArray(fav) && fav.length ? fav : ["sxb", "drb7h", "shongxbong", "aboflah"];

    const grp = JSON.parse(localStorage.getItem(STORAGE_KEYS.GROUPS) || "null");
    state.groups = Array.isArray(grp) ? grp : [
      { id: "g1", name: "نخبة Kick العرب", channels: ["sxb", "drb7h", "shongxbong", "aboflah"] }
    ];

    const hist = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || "[]");
    state.history = Array.isArray(hist) ? hist : [];

    const prof = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE) || "null");
    if (prof) state.profile = { ...state.profile, ...prof };

    const gUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.GOOGLE_USER) || "null");
    if (gUser) state.googleUser = gUser;

    const gCid = localStorage.getItem(STORAGE_KEYS.GOOGLE_CID);
    if (gCid) state.googleClientId = gCid;

    const stats = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS) || "null");
    if (stats) state.stats = { totalSeconds: stats.totalSeconds || 0, byChannel: stats.byChannel || {} };

    const set = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || "null");
    if (set) {
      state.settings = { ...state.settings, ...set };
      if (set.lang) state.lang = set.lang;
      if (set.defaultStreamMode) state.defaultStreamMode = set.defaultStreamMode;
      if (typeof set.smartBandwidth === "boolean") state.smartBandwidth = set.smartBandwidth;
    }

    const kb = JSON.parse(localStorage.getItem(STORAGE_KEYS.KEYBINDS) || "null");
    if (kb) {
      for (const k of Object.keys(DEFAULT_KEYBINDS)) {
        if (kb[k]?.code) state.keybinds[k].code = kb[k].code;
      }
    }
  } catch (e) {
    console.warn("State load fallback:", e);
  }
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({
    ...state.settings,
    lang: state.lang,
    defaultStreamMode: state.defaultStreamMode,
    smartBandwidth: state.smartBandwidth
  }));
}

function saveFavorites() {
  localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites));
}

function saveGroups() {
  localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(state.groups));
}

function saveHistory() {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history.slice(0, 12)));
}

function saveStats() {
  localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(state.stats));
}

/* IndexedDB for Video Clips */
function initIndexedDB() {
  return new Promise((resolve) => {
    const req = indexedDB.open("QORT_Pro_Clips_DB", 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("clips")) {
        db.createObjectStore("clips", { keyPath: "id" });
      }
    };
    req.onsuccess = (e) => {
      state.db = e.target.result;
      loadClipsFromDB().then(resolve);
    };
    req.onerror = () => resolve();
  });
}

function loadClipsFromDB() {
  return new Promise((resolve) => {
    if (!state.db) return resolve();
    const tx = state.db.transaction("clips", "readonly");
    const store = tx.objectStore("clips");
    const req = store.getAll();
    req.onsuccess = () => {
      state.clips = (req.result || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      renderClips();
      updateStatsUI();
      resolve();
    };
    req.onerror = () => resolve();
  });
}

function putClipInDB(clipObj) {
  return new Promise((resolve, reject) => {
    if (!state.db) return reject(new Error("DB unavailable"));
    const tx = state.db.transaction("clips", "readwrite");
    tx.objectStore("clips").put(clipObj);
    tx.oncomplete = () => loadClipsFromDB().then(resolve);
    tx.onerror = () => reject(tx.error);
  });
}

function deleteClipFromDB(id) {
  return new Promise((resolve) => {
    if (!state.db) return resolve();
    const tx = state.db.transaction("clips", "readwrite");
    tx.objectStore("clips").delete(id);
    tx.oncomplete = () => loadClipsFromDB().then(resolve);
  });
}

/* =========================================================
   LANGUAGE (RTL / LTR) & APPEARANCE
   ========================================================= */
function applyLanguage() {
  const isEn = state.lang === "en";
  document.documentElement.lang = isEn ? "en" : "ar";
  document.documentElement.dir = isEn ? "ltr" : "rtl";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.getAttribute("data-i18n");
    if (k) el.textContent = t(k);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const k = el.getAttribute("data-i18n-placeholder");
    if (k) el.placeholder = t(k);
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const k = el.getAttribute("data-i18n-title");
    if (k) el.title = t(k);
  });

  const langBtn = document.getElementById("langToggleBtn");
  if (langBtn) langBtn.textContent = isEn ? "🌐 عربي" : "🌐 EN";

  const langSel = document.getElementById("settingsLangSelect");
  if (langSel) langSel.value = state.lang;

  updateProfileUI();
  renderHotkeys();
  updateStatsUI();
}

function toggleLanguage() {
  setLanguage(state.lang === "ar" ? "en" : "ar");
}

function setLanguage(lang) {
  state.lang = lang === "en" ? "en" : "ar";
  saveSettings();
  applyLanguage();
  renderVideoGrid();
  renderHomeLiveCards();
  renderDiscoveryCards();
  showToast(state.lang === "en" ? "Switched to English (LTR)" : "تم التبديل إلى العربية (RTL)");
}

function applyAppearance() {
  document.body.setAttribute("data-theme", state.settings.theme || "green");
  document.body.classList.toggle("oled", !!state.settings.oled);
  document.body.classList.toggle("sticky-mobile", !!state.settings.stickyMobile);
  document.documentElement.style.setProperty("--chat-w", (state.settings.chatWidth || 350) + "px");

  const oledBtn = document.getElementById("oledBtn");
  if (oledBtn) oledBtn.classList.toggle("active", !!state.settings.oled);

  document.querySelectorAll(".theme-dot").forEach((dot) => {
    dot.classList.toggle("active", dot.getAttribute("onclick")?.includes(`'${state.settings.theme}'`));
  });

  updateSmartBandwidthUI();

  const engSel = document.getElementById("settingsDefaultEngine");
  if (engSel) engSel.value = state.defaultStreamMode;

  const globalModeBtn = document.getElementById("globalStreamModeBtn");
  if (globalModeBtn) {
    globalModeBtn.textContent = state.defaultStreamMode === "hls" ? "⚡ بث مباشر (HLS)" : "🎬 مشغل Kick (Embed)";
    globalModeBtn.classList.toggle("active", state.defaultStreamMode === "hls");
  }
}

function setTheme(theme, el) {
  state.settings.theme = theme;
  saveSettings();
  applyAppearance();
}

function toggleOled() {
  state.settings.oled = !state.settings.oled;
  saveSettings();
  applyAppearance();
}

function toggleStickyMobile() {
  state.settings.stickyMobile = !state.settings.stickyMobile;
  saveSettings();
  applyAppearance();
  showToast(state.settings.stickyMobile ? "تم تفعيل تثبيت المشغل للجوال" : "تم إلغاء تثبيت المشغل");
}

/* =========================================================
   GOOGLE IDENTITY SERVICES (GIS) SIGN-IN & PROFILE
   ========================================================= */
function parseJwtPayload(token) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function initGoogleAuth() {
  const cidInput = document.getElementById("googleClientIdInput");
  if (cidInput) cidInput.value = state.googleClientId;

  updateGoogleAuthUI();

  const tryInit = () => {
    if (!window.google || !google.accounts || !google.accounts.id) return false;
    try {
      google.accounts.id.initialize({
        client_id: state.googleClientId,
        callback: handleGoogleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true
      });
      const renderArea = document.getElementById("googleBtnRenderArea");
      if (renderArea) {
        renderArea.innerHTML = "";
        google.accounts.id.renderButton(renderArea, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "signin_with",
          locale: state.lang === "en" ? "en" : "ar"
        });
      }
      return true;
    } catch (e) {
      console.warn("Google GIS init warning:", e);
      return false;
    }
  };

  if (!tryInit()) {
    let attempts = 0;
    const poll = setInterval(() => {
      attempts++;
      if (tryInit() || attempts > 20) clearInterval(poll);
    }, 500);
  }
}

function handleGoogleCredentialResponse(response) {
  if (!response || !response.credential) return;
  const payload = parseJwtPayload(response.credential);
  if (!payload) {
    showToast("تعذر قراءة بيانات حساب Google", true);
    return;
  }
  state.googleUser = {
    name: payload.name || payload.given_name || "Google User",
    email: payload.email || "",
    picture: payload.picture || "",
    sub: payload.sub || ""
  };
  localStorage.setItem(STORAGE_KEYS.GOOGLE_USER, JSON.stringify(state.googleUser));

  // Sync display name & avatar with profile if default
  state.profile.displayName = state.googleUser.name;
  if (state.googleUser.picture) {
    state.profile.avatarUrl = state.googleUser.picture;
    state.profile.presetIcon = "";
  }
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state.profile));

  updateGoogleAuthUI();
  updateProfileUI();
  showToast(state.lang === "en" ? `Signed in as ${state.googleUser.name}` : `مرحباً ${state.googleUser.name}! تم ربط حساب Google`);
}

function signOutGoogle() {
  state.googleUser = null;
  localStorage.removeItem(STORAGE_KEYS.GOOGLE_USER);
  if (window.google && google.accounts && google.accounts.id) {
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
  }
  updateGoogleAuthUI();
  updateProfileUI();
  showToast(state.lang === "en" ? "Signed out of Google" : "تم تسجيل الخروج من حساب Google");
}

function updateGoogleClientId() {
  const val = (document.getElementById("googleClientIdInput")?.value || "").trim();
  if (!val || !val.includes(".apps.googleusercontent.com")) {
    showToast("يرجى إدخال Client ID صحيح ينتهي بـ .apps.googleusercontent.com", true);
    return;
  }
  state.googleClientId = val;
  localStorage.setItem(STORAGE_KEYS.GOOGLE_CID, val);
  initGoogleAuth();
  showToast("تم تحديث مفتاح Google Client ID بنجاح");
}

function updateGoogleAuthUI() {
  const signedCard = document.getElementById("googleSignedCard");
  const btnArea = document.getElementById("googleBtnRenderArea");
  const headerDot = document.getElementById("headerGoogleDot");

  if (state.googleUser) {
    if (signedCard) signedCard.style.display = "flex";
    if (btnArea) btnArea.style.display = "none";
    if (headerDot) headerDot.style.display = "inline-flex";
    const pic = document.getElementById("googleUserPic");
    const nameEl = document.getElementById("googleUserName");
    const emailEl = document.getElementById("googleUserEmail");
    if (pic) pic.src = state.googleUser.picture || "";
    if (nameEl) nameEl.textContent = state.googleUser.name;
    if (emailEl) emailEl.textContent = state.googleUser.email;
  } else {
    if (signedCard) signedCard.style.display = "none";
    if (btnArea) btnArea.style.display = "block";
    if (headerDot) headerDot.style.display = "none";
  }
}

function updateProfileUI() {
  const name = (state.googleUser?.name || state.profile.displayName || "QORT").trim();
  const kick = (state.profile.kickUser || "qort_pro").replace(/^@/, "");
  const bio = state.profile.bio || "";
  const avatarUrl = state.profile.avatarUrl || state.googleUser?.picture || "";
  const icon = state.profile.presetIcon || "";

  const headerName = document.getElementById("headerDisplayName");
  if (headerName) headerName.textContent = name.split(" ")[0];

  const homeGreet = document.getElementById("homeGreeting");
  if (homeGreet) {
    homeGreet.textContent = state.lang === "en"
      ? `Welcome back, ${name} 👋`
      : `أهلاً بك يا ${name} في QORT Pro 👋`;
  }

  const renderAvatarInto = (el) => {
    if (!el) return;
    if (avatarUrl) {
      el.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    } else if (icon) {
      el.textContent = icon;
    } else {
      el.textContent = (name[0] || "Q").toUpperCase();
    }
  };

  renderAvatarInto(document.getElementById("headerAvatar"));
  renderAvatarInto(document.getElementById("settingsAvatarPreview"));

  const sName = document.getElementById("settingsNamePreview");
  const sHandle = document.getElementById("settingsKickHandlePreview");
  const sBio = document.getElementById("settingsBioPreview");
  if (sName) sName.textContent = name;
  if (sHandle) sHandle.textContent = "@" + kick;
  if (sBio) sBio.textContent = bio;

  const inName = document.getElementById("profDisplayName");
  const inKick = document.getElementById("profKickUser");
  const inBio = document.getElementById("profBio");
  const inAv = document.getElementById("profAvatarUrl");
  if (inName && document.activeElement !== inName) inName.value = state.profile.displayName || "";
  if (inKick && document.activeElement !== inKick) inKick.value = state.profile.kickUser || "";
  if (inBio && document.activeElement !== inBio) inBio.value = state.profile.bio || "";
  if (inAv && document.activeElement !== inAv) inAv.value = state.profile.avatarUrl || "";
}

function pickPresetAvatar(icon) {
  state.profile.presetIcon = icon;
  if (icon) state.profile.avatarUrl = "";
  updateProfileUI();
}

function saveUserProfile() {
  state.profile.displayName = (document.getElementById("profDisplayName")?.value || "").trim() || "مشاهد QORT";
  state.profile.kickUser = (document.getElementById("profKickUser")?.value || "").trim();
  state.profile.bio = (document.getElementById("profBio")?.value || "").trim();
  const url = (document.getElementById("profAvatarUrl")?.value || "").trim();
  if (url) {
    state.profile.avatarUrl = url;
    state.profile.presetIcon = "";
  }
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state.profile));
  updateProfileUI();
  showToast(state.lang === "en" ? "Profile saved!" : "تم حفظ بيانات الحساب بنجاح");
}

/* =========================================================
   ROOM & SETTINGS NAVIGATION
   ========================================================= */
function switchRoom(room) {
  state.room = room;
  document.querySelectorAll(".room-view").forEach((v) => v.classList.toggle("active", v.id === "room-" + room));
  document.querySelectorAll(".top-room-btn, .dock-btn").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-room") === room);
  });
  const gear = document.getElementById("headerGearBtn");
  if (gear) gear.classList.toggle("active", room === "settings");

  // Mini Now Playing pill when leaving Live room while a stream is active
  const activeCh = state.slots.find((s) => s.channel)?.channel;
  const mini = document.getElementById("miniNowPlaying");
  if (mini) {
    mini.classList.toggle("show", room !== "live" && !!activeCh);
    const txt = document.getElementById("miniNowPlayingText");
    if (txt && activeCh) txt.textContent = `${activeCh} — مباشر`;
  }

  if (room === "settings") {
    updateStatsUI();
    renderHotkeys();
  }
}

function openSettingsSection(pane) {
  switchRoom("settings");
  document.querySelectorAll(".s-nav-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-spane") === pane));
  document.querySelectorAll(".settings-pane").forEach((p) => p.classList.toggle("active", p.id === "spane-" + pane));
}

/* =========================================================
   KICK API & LIVE STREAM STATUS + DISCOVERY (#5)
   ========================================================= */
async function fetchKickChannelInfo(slug) {
  slug = sanitizeSlug(slug);
  if (!slug) return null;

  const endpoints = [
    `https://kick.com/api/v2/channels/${slug}`,
    `https://kick.com/api/v1/channels/${slug}`
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) continue;
      const data = await res.json();
      const ls = data.livestream || null;
      const info = {
        slug,
        name: data.user?.username || data.slug || slug,
        avatar: data.user?.profile_pic || "",
        isLive: !!ls && ls.is_live !== false,
        title: ls?.session_title || data.previous_livestreams?.[0]?.session_title || "",
        viewers: ls?.viewer_count || 0,
        category: ls?.categories?.[0]?.name || "",
        language: ls?.language || "ar",
        thumbnail: ls?.thumbnail?.url || ls?.thumbnail?.src || data.banner_image?.url || "",
        playbackUrl: data.playback_url || "",
        updatedAt: Date.now()
      };
      const prev = state.channelCache[slug];
      if (state.settings.notifications && prev && !prev.isLive && info.isLive && Notification.permission === "granted") {
        new Notification(`🔴 ${info.name} بدأ البث الآن على Kick!`, {
          body: info.title || "اضغط للمشاهدة في QORT Pro",
          icon: info.avatar || undefined
        });
      }
      state.channelCache[slug] = info;
      return info;
    } catch (e) {
      // try next endpoint
    }
  }
  return state.channelCache[slug] || {
    slug,
    name: slug,
    avatar: "",
    isLive: false,
    title: "",
    viewers: 0,
    category: "",
    playbackUrl: "",
    updatedAt: Date.now()
  };
}

async function refreshAllStatuses(manual = false) {
  const allSlugs = Array.from(new Set([...state.favorites, ...DEFAULT_TOP_CREATORS.slice(0, 8)]));
  if (manual) showToast(state.lang === "en" ? "Refreshing live channels..." : "جاري تحديث حالة البثوث...");

  await Promise.allSettled(allSlugs.map((s) => fetchKickChannelInfo(s)));

  renderHomeLiveCards();
  renderFavorites();
  renderTopCreators();

  const now = new Date();
  const timeStr = now.toLocaleTimeString(state.lang === "en" ? "en-US" : "ar-SA", { hour: "2-digit", minute: "2-digit" });
  const lbl = document.getElementById("lastCheckTime");
  if (lbl) {
    lbl.textContent = state.lang === "en" ? `Updated at ${timeStr}` : `آخر تحديث: ${timeStr}`;
  }
}

function renderStreamCardHTML(info) {
  const initials = (info.name?.[0] || "K").toUpperCase();
  const thumbHtml = info.thumbnail
    ? `<img class="preview" src="${escapeHtml(info.thumbnail)}" alt="${escapeHtml(info.name)}" loading="lazy" onerror="this.style.display='none'">`
    : `<div class="kick-card-fallback"><div class="big-av">${info.avatar ? `<img src="${escapeHtml(info.avatar)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : initials}</div></div>`;

  const avHtml = info.avatar
    ? `<img class="kick-card-av" src="${escapeHtml(info.avatar)}" alt="" loading="lazy">`
    : `<div class="kick-card-av">${initials}</div>`;

  return `
    <article class="kick-card" onclick="openChannelInLive('${escapeHtml(info.slug)}')">
      <div class="kick-card-thumb">
        ${thumbHtml}
        <span class="kick-viewer-pill"><span class="vdot"></span>${Number(info.viewers || 0).toLocaleString()}</span>
        ${info.category ? `<span class="kick-cat-pill">${escapeHtml(info.category)}</span>` : ""}
      </div>
      <div class="kick-card-body">
        ${avHtml}
        <div class="kick-card-meta">
          <div class="kick-card-title">${escapeHtml(info.title || info.name)}</div>
          <div class="kick-card-name">
            <span>${escapeHtml(info.name)}</span>
            ${info.language ? `<span class="kick-lang-tag">${escapeHtml(info.language.toUpperCase())}</span>` : ""}
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderHomeLiveCards() {
  const grid = document.getElementById("homeLiveCards");
  const badge = document.getElementById("homeLiveCountBadge");
  if (!grid) return;

  const liveList = Object.values(state.channelCache)
    .filter((c) => c && c.isLive)
    .sort((a, b) => (b.viewers || 0) - (a.viewers || 0));

  if (badge) badge.textContent = liveList.length ? `(${liveList.length})` : "";

  if (!liveList.length) {
    grid.innerHTML = `<div class="empty">${state.lang === "en" ? "No tracked channels live right now. Search any Kick channel above or explore trending categories below." : "لا توجد قنوات من قائمتك تبث الآن — ابحث عن أي قناة بالأعلى أو تصفح البثوث الرائجة بالأسفل."}</div>`;
    return;
  }

  grid.innerHTML = liveList.map(renderStreamCardHTML).join("");
}

/* Discovery Categories (#5) */
async function loadDiscoveryStreams(manual = false) {
  const grid = document.getElementById("discoveryLiveCards");
  if (!grid) return;

  if (manual || !state.discoveryStreams.length) {
    grid.innerHTML = Array.from({ length: 4 }).map(() => `
      <div class="kick-card skeleton-card" aria-hidden="true">
        <div class="kick-card-thumb skeleton-shimmer"></div>
        <div class="kick-card-body">
          <div class="kick-card-av skeleton-shimmer"></div>
          <div class="kick-card-meta">
            <div class="skeleton-line w-80 skeleton-shimmer"></div>
            <div class="skeleton-line w-50 skeleton-shimmer"></div>
          </div>
        </div>
      </div>
    `).join("");
  }

  try {
    const res = await fetch("https://kick.com/stream/featured-livestreams/ar", { headers: { Accept: "application/json" } });
    if (res.ok) {
      const json = await res.json();
      const arr = Array.isArray(json) ? json : (json.data || []);
      if (arr.length) {
        state.discoveryStreams = arr.map((item) => {
          const ch = item.channel || {};
          const u = ch.user || {};
          return {
            slug: ch.slug || item.slug || "",
            name: u.username || ch.slug || "Streamer",
            avatar: u.profile_pic || "",
            isLive: true,
            title: item.session_title || "",
            viewers: item.viewer_count || 0,
            category: item.categories?.[0]?.name || "",
            catSlug: item.categories?.[0]?.slug || "",
            language: item.language || "ar",
            thumbnail: item.thumbnail?.src || item.thumbnail?.url || ""
          };
        }).filter((x) => x.slug);
      }
    }
  } catch (e) {
    // Fallback to cached live channels if CORS blocks featured endpoint
  }

  if (!state.discoveryStreams.length) {
    state.discoveryStreams = Object.values(state.channelCache).filter((c) => c && c.isLive);
  }

  renderDiscoveryCards();
}

function selectDiscoveryCategory(cat, btn) {
  state.discoveryCategory = cat;
  document.querySelectorAll("#discoveryCategories .cat-chip").forEach((b) => b.classList.toggle("active", b === btn));
  renderDiscoveryCards();
}

function renderDiscoveryCards() {
  const grid = document.getElementById("discoveryLiveCards");
  if (!grid) return;

  let list = [...state.discoveryStreams];
  if (state.discoveryCategory !== "all") {
    list = list.filter((s) => {
      const c = (s.category + " " + (s.catSlug || "") + " " + s.title).toLowerCase();
      if (state.discoveryCategory === "just-chatting") return c.includes("chat") || c.includes("سوالف") || c.includes("talk");
      if (state.discoveryCategory === "irl") return c.includes("irl") || c.includes("travel") || c.includes("فلوق");
      if (state.discoveryCategory === "games") return !c.includes("chat") && !c.includes("irl");
      if (state.discoveryCategory === "sports") return c.includes("sport") || c.includes("football") || c.includes("fifa") || c.includes("ea sports") || c.includes("كورة");
      return true;
    });
  }

  if (!list.length) {
    grid.innerHTML = `<div class="empty">${state.lang === "en" ? "No streams in this category right now." : "لا توجد بثوث متاحة في هذا القسم حالياً."}</div>`;
    return;
  }

  grid.innerHTML = list.slice(0, 8).map(renderStreamCardHTML).join("");
}

function renderTopCreators() {
  const wrap = document.getElementById("topList");
  if (!wrap) return;
  wrap.innerHTML = DEFAULT_TOP_CREATORS.map((slug) => {
    const info = state.channelCache[slug] || { slug, name: slug, isLive: false };
    const isFav = state.favorites.includes(slug);
    return `
      <div class="streamer-item ${info.isLive ? "is-live" : ""}">
        <button class="streamer-btn" onclick="openChannelInLive('${slug}')">
          <div class="st-avatar-wrap">
            ${info.avatar ? `<img class="st-avatar" src="${escapeHtml(info.avatar)}" alt="">` : `<div class="st-avatar">${slug[0].toUpperCase()}</div>`}
            <span class="live-dot ${info.isLive ? "on" : ""}"></span>
          </div>
          <div class="st-info">
            <span class="st-name">${escapeHtml(info.name)}</span>
            <span class="st-sub ${info.isLive ? "live-txt" : ""}">
              ${info.isLive ? `🔴 ${Number(info.viewers || 0).toLocaleString()}` : (state.lang === "en" ? "Offline" : "غير متصل")}
            </span>
          </div>
        </button>
        <button class="remove-btn" title="${isFav ? "في المفضلة" : "إضافة للمفضلة"}" onclick="toggleFavorite('${slug}')">${isFav ? "❤️" : "🤍"}</button>
      </div>
    `;
  }).join("");
}

/* =========================================================
   SEARCH & AUTOCOMPLETE
   ========================================================= */
function setupSearchAutocomplete() {
  const input = document.getElementById("channelName");
  const box = document.getElementById("autocompleteBox");
  if (!input || !box) return;

  input.addEventListener("input", () => {
    const q = sanitizeSlug(input.value);
    if (!q) {
      box.classList.remove("show");
      return;
    }
    const pool = Array.from(new Set([...state.favorites, ...DEFAULT_TOP_CREATORS, ...state.history]));
    const matches = pool.filter((s) => s.includes(q)).slice(0, 6);
    if (!matches.includes(q)) matches.unshift(q);

    box.innerHTML = matches.map((slug) => {
      const info = state.channelCache[slug] || { slug, name: slug, isLive: false };
      return `
        <div class="ac-item" onclick="selectAutocomplete('${slug}')">
          <div class="ac-left">
            ${info.avatar ? `<img class="ac-avatar" src="${escapeHtml(info.avatar)}" alt="">` : `<div class="ac-avatar" style="display:flex;align-items:center;justify-content:center;font-weight:900;color:var(--accent)">${slug[0].toUpperCase()}</div>`}
            <div>
              <div class="ac-name">${escapeHtml(info.name)}</div>
              <div class="ac-title">${escapeHtml(info.title || "kick.com/" + slug)}</div>
            </div>
          </div>
          <span class="ac-badge ${info.isLive ? "live" : "off"}">${info.isLive ? "🔴 LIVE" : "KICK"}</span>
        </div>
      `;
    }).join("");
    box.classList.add("show");
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const slug = sanitizeSlug(input.value);
      if (slug) {
        box.classList.remove("show");
        openChannelInLive(slug);
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-input-wrap")) box.classList.remove("show");
  });
}

function selectAutocomplete(slug) {
  const input = document.getElementById("channelName");
  const box = document.getElementById("autocompleteBox");
  if (input) input.value = slug;
  if (box) box.classList.remove("show");
  openChannelInLive(slug);
}

/* =========================================================
   MULTI-STREAM PLAYER, HLS 1080p60 & SMART BANDWIDTH (#2)
   ========================================================= */
function getVisibleSlotCount() {
  if (state.layout === 1) return 1;
  if (state.layout === 2) return 2;
  return 4;
}

function setLayout(layout) {
  state.layout = layout;
  document.querySelectorAll(".layout-btn").forEach((b) => {
    b.classList.toggle("active", String(b.getAttribute("data-layout")) === String(layout));
  });

  const grid = document.getElementById("videoGrid");
  if (grid) {
    grid.className = "video-grid layout-" + layout;
  }

  const count = getVisibleSlotCount();
  if (state.activeSlot >= count) state.activeSlot = 0;

  const autoDjWrap = document.getElementById("autoDjWrap");
  const syncBtn = document.getElementById("syncBarToggleBtn");
  if (autoDjWrap) autoDjWrap.style.display = count > 1 ? "inline-flex" : "none";
  if (syncBtn) syncBtn.style.display = count > 1 ? "inline-flex" : "none";

  renderVideoGrid();
  enforceSmartBandwidth();
}

function openChannelInLive(slug, targetSlot = null) {
  slug = sanitizeSlug(slug);
  if (!slug) return;
  switchRoom("live");
  const idx = targetSlot !== null ? targetSlot : state.activeSlot;
  loadChannelIntoSlot(idx, slug);
}

function playFromLiveInput() {
  const inp = document.getElementById("liveQuickInput");
  const slug = sanitizeSlug(inp?.value || "");
  if (!slug) return;
  inp.value = "";
  loadChannelIntoSlot(state.activeSlot, slug);
}

function addFavoriteFromLive() {
  const ch = state.slots[state.activeSlot]?.channel;
  if (!ch) {
    showToast("شغّل قناة أولاً لإضافتها إلى المفضلة", true);
    return;
  }
  if (!state.favorites.includes(ch)) {
    state.favorites.unshift(ch);
    saveFavorites();
    renderFavorites();
    renderTopCreators();
    showToast(`تمت إضافة ${ch} إلى المفضلة ❤️`);
  } else {
    showToast(`${ch} موجود بالفعل في المفضلة`);
  }
}

function toggleGlobalStreamMode() {
  state.defaultStreamMode = state.defaultStreamMode === "hls" ? "embed" : "hls";
  saveSettings();
  applyAppearance();
  const active = state.slots[state.activeSlot];
  if (active && active.channel) {
    active.mode = state.defaultStreamMode;
    loadChannelIntoSlot(state.activeSlot, active.channel);
  }
}

function setDefaultStreamModeFromSettings(val) {
  state.defaultStreamMode = val === "embed" ? "embed" : "hls";
  saveSettings();
  applyAppearance();
}

/* Smart Bandwidth Saver (#2): Slot 0 = Max Quality (1080p60), Slots 1..3 = ~480p */
function toggleSmartBandwidth() {
  state.smartBandwidth = !state.smartBandwidth;
  saveSettings();
  updateSmartBandwidthUI();
  enforceSmartBandwidth();
  showToast(
    state.smartBandwidth
      ? (state.lang === "en" ? "Smart Bandwidth ON: Main 1080p60, Side 480p" : "توفير الباندويث الذكي مفعّل: الرئيسية 1080p60 والجانبية 480p")
      : (state.lang === "en" ? "Smart Bandwidth OFF: All slots Auto" : "تم إيقاف التوفير الذكي: جميع الشاشات بأعلى جودة")
  );
}

function updateSmartBandwidthUI() {
  const btn1 = document.getElementById("smartBwBtn");
  const btn2 = document.getElementById("settingsSmartBwBtn");
  if (btn1) btn1.classList.toggle("active", state.smartBandwidth);
  if (btn2) {
    btn2.classList.toggle("active", state.smartBandwidth);
    btn2.textContent = state.smartBandwidth ? t("enabled_badge") : t("disabled_badge");
  }
}

function enforceSmartBandwidth() {
  state.slots.forEach((slot, idx) => {
    if (!slot.hlsInstance || !slot.levels || !slot.levels.length) return;
    if (!state.smartBandwidth) {
      slot.hlsInstance.currentLevel = -1;
      slot.quality = -1;
      return;
    }
    if (idx === 0) {
      // Main slot: highest available quality (1080p60)
      const topIdx = slot.levels.length - 1;
      slot.hlsInstance.currentLevel = topIdx;
      slot.quality = topIdx;
    } else {
      // Secondary slots: target <= 480p to save bandwidth
      let best480 = 0;
      slot.levels.forEach((lvl, lIdx) => {
        if ((lvl.height || 0) <= 480) best480 = lIdx;
      });
      slot.hlsInstance.currentLevel = best480;
      slot.quality = best480;
    }
  });
}

function destroySlotHls(idx) {
  const slot = state.slots[idx];
  if (!slot) return;
  if (slot.dvrRecorder && slot.dvrRecorder.state !== "inactive") {
    try { slot.dvrRecorder.stop(); } catch (e) {}
  }
  slot.dvrRecorder = null;
  slot.dvrBufferChunks = [];
  if (slot.hlsInstance) {
    try { slot.hlsInstance.destroy(); } catch (e) {}
    slot.hlsInstance = null;
  }
}

async function loadChannelIntoSlot(idx, slug) {
  slug = sanitizeSlug(slug);
  if (!slug || !state.slots[idx]) return;

  destroySlotHls(idx);

  const slot = state.slots[idx];
  slot.channel = slug;
  slot.mode = slot.mode || state.defaultStreamMode;
  slot.muted = idx !== state.activeSlot;
  slot.levels = [];
  slot.quality = -1;

  // Update watch history
  state.history = [slug, ...state.history.filter((x) => x !== slug)].slice(0, 12);
  saveHistory();
  renderHistoryBar();

  // Dock live indicator
  const dockDot = document.getElementById("dockLiveDot");
  if (dockDot) dockDot.classList.add("show");

  renderVideoGrid();
  updateChatForChannel(slug);
  updateFooterNowPlaying();

  if (slot.mode === "hls") {
    const info = await fetchKickChannelInfo(slug);
    const playbackUrl = info?.playbackUrl || "";
    slot.playbackUrl = playbackUrl;

    const videoEl = document.getElementById(`hls-video-${idx}`);
    const loader = document.getElementById(`slot-loader-${idx}`);
    if (loader) loader.classList.add("show");

    if (playbackUrl && videoEl && window.Hls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30
      });
      slot.hlsInstance = hls;
      hls.loadSource(playbackUrl);
      hls.attachMedia(videoEl);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        if (loader) loader.classList.remove("show");
        slot.levels = data.levels || [];
        enforceSmartBandwidth();
        renderVideoGridQualitySelect(idx);
        videoEl.muted = slot.muted;
        videoEl.play().catch(() => {});
        startSlotDvrRingBuffer(idx, videoEl);
        updateDvrBarVisibility();
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          if (loader) loader.classList.remove("show");
          destroySlotHls(idx);
          slot.mode = "embed";
          renderVideoGrid();
        }
      });
    } else if (playbackUrl && videoEl && videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari / iOS native HLS
      videoEl.src = playbackUrl;
      videoEl.addEventListener("loadedmetadata", () => {
        if (loader) loader.classList.remove("show");
        videoEl.muted = slot.muted;
        videoEl.play().catch(() => {});
        startSlotDvrRingBuffer(idx, videoEl);
        updateDvrBarVisibility();
      }, { once: true });
    } else {
      // Fallback to Kick Embed if channel offline or playback_url unavailable
      if (loader) loader.classList.remove("show");
      slot.mode = "embed";
      renderVideoGrid();
    }
  }
}

function renderVideoGridQualitySelect(idx) {
  const sel = document.getElementById(`slot-q-${idx}`);
  const slot = state.slots[idx];
  if (!sel || !slot || !slot.levels.length) return;
  let opts = `<option value="-1">Auto</option>`;
  slot.levels.forEach((lvl, i) => {
    const label = lvl.height ? `${lvl.height}p${lvl.frameRate >= 50 ? "60" : ""}` : `L${i + 1}`;
    opts += `<option value="${i}" ${slot.quality === i ? "selected" : ""}>${label}</option>`;
  });
  sel.innerHTML = opts;
}

function changeSlotQuality(idx, val) {
  const slot = state.slots[idx];
  if (!slot || !slot.hlsInstance) return;
  const lvl = parseInt(val, 10);
  slot.quality = lvl;
  slot.hlsInstance.currentLevel = lvl;
}

function renderVideoGrid() {
  const grid = document.getElementById("videoGrid");
  if (!grid) return;

  const visibleCount = getVisibleSlotCount();
  let html = "";

  for (let i = 0; i < visibleCount; i++) {
    const slot = state.slots[i];
    const isSel = i === state.activeSlot;

    if (!slot.channel) {
      html += `
        <div class="video-slot ${isSel ? "selected" : ""}" onclick="selectSlot(${i})"
             ondragover="event.preventDefault();this.classList.add('drag-over')"
             ondragleave="this.classList.remove('drag-over')"
             ondrop="handleSlotDrop(event, ${i})">
          <div class="slot-empty" onclick="promptSlotChannel(${i})">
            <span class="plus">＋</span>
            <strong>${state.lang === "en" ? `Screen ${i + 1}` : `شاشة ${i + 1}`}</strong>
            <span>${state.lang === "en" ? "Click to add a Kick streamer" : "اضغط لإضافة قناة Kick"}</span>
          </div>
        </div>
      `;
      continue;
    }

    const isHls = slot.mode === "hls";
    html += `
      <div class="video-slot ${isSel ? "selected" : ""}" onclick="selectSlot(${i})"
           ondragover="event.preventDefault();this.classList.add('drag-over')"
           ondragleave="this.classList.remove('drag-over')"
           ondrop="handleSlotDrop(event, ${i})">
        <div class="slot-bar" onclick="event.stopPropagation()">
          <div class="slot-title" draggable="true" ondragstart="handleSlotDragStart(event, ${i})">
            <span>⠿</span>
            <span>${escapeHtml(slot.channel)}</span>
            <span class="slot-engine-badge ${isHls ? "" : "embed"}">${isHls ? "HLS" : "EMBED"}</span>
          </div>
          <div class="slot-actions">
            ${isHls ? `<select class="slot-quality-select" id="slot-q-${i}" onchange="changeSlotQuality(${i}, this.value)"><option value="-1">Auto</option></select>` : ""}
            <button class="slot-btn" onclick="toggleSlotMute(${i})" title="كتم/صوت">${slot.muted ? "🔇" : "🔊"}</button>
            ${i > 0 ? `<button class="slot-btn" onclick="swapSlots(${i}, 0)" title="نقل للرئيسية">⭐</button>` : ""}
            <button class="slot-btn" onclick="toggleSlotEngine(${i})" title="تبديل HLS/Embed">🔄</button>
            <button class="slot-btn del" onclick="clearSlot(${i})" title="إغلاق">✕</button>
          </div>
        </div>

        ${isHls
          ? `<div class="slot-loading-overlay" id="slot-loader-${i}"><div class="mini-spin"></div><span>${state.lang === "en" ? "Connecting to 1080p60 HLS stream..." : "جاري الاتصال بالبث المباشر 1080p60..."}</span></div>
             <video class="hls-video" id="hls-video-${i}" playsinline controls ${slot.muted ? "muted" : ""}></video>`
          : `<iframe src="https://player.kick.com/${encodeURIComponent(slot.channel)}?autoplay=true&muted=${slot.muted}" allowfullscreen allow="autoplay; fullscreen; picture-in-picture"></iframe>`
        }
      </div>
    `;
  }

  grid.innerHTML = html;

  // Re-attach HLS streams if DOM was rebuilt
  for (let i = 0; i < visibleCount; i++) {
    const slot = state.slots[i];
    if (slot.channel && slot.mode === "hls" && slot.hlsInstance) {
      const v = document.getElementById(`hls-video-${i}`);
      if (v) {
        slot.hlsInstance.attachMedia(v);
        v.muted = slot.muted;
        v.play().catch(() => {});
        renderVideoGridQualitySelect(i);
      }
    }
  }

  updateSyncSlotsUI();
  updateDvrBarVisibility();
}

function selectSlot(idx) {
  if (state.activeSlot === idx) return;
  state.activeSlot = idx;
  document.querySelectorAll(".video-slot").forEach((el, i) => el.classList.toggle("selected", i === idx));
  const ch = state.slots[idx]?.channel;
  if (ch) updateChatForChannel(ch);
  updateFooterNowPlaying();
  updateDvrBarVisibility();
}

function promptSlotChannel(idx) {
  const name = prompt(state.lang === "en" ? "Enter Kick streamer username:" : "اكتب اسم قناة Kick:");
  if (name) loadChannelIntoSlot(idx, name);
}

function toggleSlotMute(idx) {
  const slot = state.slots[idx];
  if (!slot) return;
  slot.muted = !slot.muted;
  const v = document.getElementById(`hls-video-${idx}`);
  if (v) v.muted = slot.muted;
  else renderVideoGrid();
}

function toggleSlotEngine(idx) {
  const slot = state.slots[idx];
  if (!slot || !slot.channel) return;
  slot.mode = slot.mode === "hls" ? "embed" : "hls";
  loadChannelIntoSlot(idx, slot.channel);
}

function clearSlot(idx) {
  destroySlotHls(idx);
  state.slots[idx].channel = "";
  state.slots[idx].playbackUrl = "";
  renderVideoGrid();
  updateFooterNowPlaying();
}

let draggedSlotIdx = null;
function handleSlotDragStart(e, idx) {
  draggedSlotIdx = idx;
  e.dataTransfer.effectAllowed = "move";
}

function handleSlotDrop(e, targetIdx) {
  e.preventDefault();
  document.querySelectorAll(".video-slot").forEach((el) => el.classList.remove("drag-over"));
  if (draggedSlotIdx === null || draggedSlotIdx === targetIdx) return;
  swapSlots(draggedSlotIdx, targetIdx);
  draggedSlotIdx = null;
}

function swapSlots(a, b) {
  const temp = state.slots[a];
  state.slots[a] = state.slots[b];
  state.slots[b] = temp;
  state.activeSlot = b;
  renderVideoGrid();
  enforceSmartBandwidth();
  updateFooterNowPlaying();
}

function updateFooterNowPlaying() {
  const slot = state.slots[state.activeSlot];
  const np = document.getElementById("nowPlaying");
  const ls = document.getElementById("liveState");
  if (!np) return;

  if (!slot || !slot.channel) {
    np.textContent = t("no_channel_selected");
    if (ls) ls.textContent = "";
    return;
  }

  const info = state.channelCache[slot.channel];
  np.textContent = info?.title
    ? `🔴 ${info.name} — ${info.title}`
    : `📺 ${slot.channel}`;
  if (ls) {
    ls.textContent = info?.isLive ? `👁️ ${Number(info.viewers || 0).toLocaleString()}` : "";
  }
}

/* =========================================================
   HLS LIVE DVR TIME-SHIFT & DIRECT BUFFER CLIPPING (#3 List 2)
   ========================================================= */
function updateDvrBarVisibility() {
  const bar = document.getElementById("dvrBar");
  if (!bar) return;
  const slot = state.slots[state.activeSlot];
  const videoEl = document.getElementById(`hls-video-${state.activeSlot}`);
  const isHlsActive = slot && slot.channel && slot.mode === "hls" && videoEl;
  bar.style.display = isHlsActive ? "flex" : "none";
}

function scrubHlsDvr(offsetSec) {
  const videoEl = document.getElementById(`hls-video-${state.activeSlot}`);
  if (!videoEl || !videoEl.seekable || !videoEl.seekable.length) return;
  const liveEdge = videoEl.seekable.end(videoEl.seekable.length - 1);
  const minEdge = videoEl.seekable.start(0);
  const offset = parseFloat(offsetSec) || 0;
  const target = Math.max(minEdge, Math.min(liveEdge, liveEdge + offset));
  videoEl.currentTime = target;

  const badge = document.getElementById("dvrStatusBadge");
  const lbl = document.getElementById("dvrOffsetLabel");
  if (lbl) lbl.textContent = offset < -1 ? `${Math.round(offset)}s` : (state.lang === "en" ? "LIVE (0s)" : "مباشر (0s)");
  if (badge) {
    badge.classList.toggle("rewound", offset < -2);
    badge.textContent = offset < -2 ? "⏪ DVR" : (state.lang === "en" ? "🔴 LIVE" : "🔴 مباشر");
  }
}

function nudgeDvr(delta) {
  const slider = document.getElementById("dvrRange");
  if (!slider) return;
  const next = Math.max(-60, Math.min(0, (parseFloat(slider.value) || 0) + delta));
  slider.value = next;
  scrubHlsDvr(next);
}

function jumpDvrToLive() {
  const slider = document.getElementById("dvrRange");
  if (slider) slider.value = 0;
  scrubHlsDvr(0);
}

function startSlotDvrRingBuffer(idx, videoEl) {
  const slot = state.slots[idx];
  if (!slot || !videoEl || typeof videoEl.captureStream !== "function") return;
  try {
    const stream = videoEl.captureStream();
    if (!stream || !stream.getVideoTracks().length) return;
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const rec = new MediaRecorder(stream, { mimeType: mime });
    slot.dvrRecorder = rec;
    slot.dvrBufferChunks = [];

    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        slot.dvrBufferChunks.push({ blob: e.data, ts: Date.now() });
        const maxAge = (state.settings.autoClipSec || 30) * 1000 + 4000;
        const cutoff = Date.now() - maxAge;
        while (slot.dvrBufferChunks.length > 2 && slot.dvrBufferChunks[0].ts < cutoff) {
          slot.dvrBufferChunks.shift();
        }
      }
    };
    rec.start(1000);
  } catch (e) {
    // Fallback handled if captureStream is restricted
  }
}

function captureDirectHlsDvrClip() {
  const slot = state.slots[state.activeSlot];
  if (!slot || !slot.channel) {
    showToast(state.lang === "en" ? "Play a stream first to clip!" : "شغّل بثاً أولاً لالتقاط كليب فوري!", true);
    return;
  }
  if (slot.mode !== "hls" || !slot.dvrBufferChunks.length) {
    showToast(
      state.lang === "en"
        ? "Switch slot to HLS mode and wait a few seconds for buffer, or use Screen Record."
        : "فعّل وضع البث المباشر (HLS) وانتظر ثوانٍ لامتلاء المخزن المؤقت، أو استخدم زر التسجيل.",
      true
    );
    return;
  }
  const blob = new Blob(slot.dvrBufferChunks.map((c) => c.blob), { type: "video/webm" });
  if (blob.size < 5000) {
    showToast("المخزن المؤقت قصير جداً — انتظر 3 ثوانٍ وحاول مجدداً", true);
    return;
  }
  openEditorWithBlob(blob, slot.channel);
}

/* =========================================================
   PICTURE-IN-PICTURE (PiP) & WAKE LOCK
   ========================================================= */
async function toggleActivePiP() {
  const videoEl = document.getElementById(`hls-video-${state.activeSlot}`);
  if (!videoEl) {
    showToast(state.lang === "en" ? "PiP requires an active HLS stream slot" : "النافذة العائمة تتطلب تشغيل البث بوضع HLS المباشر", true);
    return;
  }
  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else if (document.pictureInPictureEnabled) {
      await videoEl.requestPictureInPicture();
    }
  } catch (e) {
    showToast("المتصفح منع فتح النافذة العائمة تلقائياً", true);
  }
}

async function toggleWakeLock() {
  const btn = document.getElementById("wakeLockBtn");
  if (!("wakeLock" in navigator)) {
    showToast("متصفحك لا يدعم ميزة منع قفل الشاشة", true);
    return;
  }
  try {
    if (state.wakeLock) {
      await state.wakeLock.release();
      state.wakeLock = null;
      if (btn) btn.classList.remove("active");
      showToast("تم إلغاء منع قفل الشاشة");
    } else {
      state.wakeLock = await navigator.wakeLock.request("screen");
      if (btn) btn.classList.add("active");
      showToast("☀️ تم تفعيل منع انطفاء الشاشة");
      state.wakeLock.addEventListener("release", () => {
        state.wakeLock = null;
        if (btn) btn.classList.remove("active");
      });
    }
  } catch (e) {
    showToast("تعذر تفعيل منع قفل الشاشة", true);
  }
}

/* =========================================================
   AUTO-DJ, STREAM SYNC & RESIZABLE MULTI-CHAT
   ========================================================= */
function toggleAutoDJ() {
  const btn = document.getElementById("autoDjBtn");
  if (state.autoDjTimer) {
    clearInterval(state.autoDjTimer);
    state.autoDjTimer = null;
    if (btn) btn.classList.remove("active");
    showToast("تم إيقاف Auto-DJ");
  } else {
    if (btn) btn.classList.add("active");
    restartAutoDJIfOn();
    showToast("🎛️ تم تفعيل التبديل التلقائي Auto-DJ");
  }
}

function restartAutoDJIfOn() {
  if (!state.autoDjTimer && !document.getElementById("autoDjBtn")?.classList.contains("active")) return;
  if (state.autoDjTimer) clearInterval(state.autoDjTimer);
  const sec = parseInt(document.getElementById("autoDjSec")?.value || "60", 10);
  state.autoDjTimer = setInterval(() => {
    const count = getVisibleSlotCount();
    const populated = [];
    for (let i = 0; i < count; i++) if (state.slots[i].channel) populated.push(i);
    if (populated.length > 1) {
      const nextIdx = populated[(populated.indexOf(state.activeSlot) + 1) % populated.length];
      selectSlot(nextIdx);
    }
  }, sec * 1000);
}

function toggleSyncBar() {
  document.getElementById("syncBar")?.classList.toggle("show");
  updateSyncSlotsUI();
}

function updateSyncSlotsUI() {
  const list = document.getElementById("syncSlotsList");
  if (!list) return;
  const count = getVisibleSlotCount();
  let html = "";
  for (let i = 0; i < count; i++) {
    const ch = state.slots[i].channel;
    if (!ch) continue;
    html += `<span class="sync-chip"><span>${escapeHtml(ch)}</span><button class="btn ghost xs" onclick="loadChannelIntoSlot(${i}, '${escapeHtml(ch)}')">↻</button></span>`;
  }
  list.innerHTML = html;
}

function syncReloadAll() {
  const count = getVisibleSlotCount();
  for (let i = 0; i < count; i++) {
    if (state.slots[i].channel) loadChannelIntoSlot(i, state.slots[i].channel);
  }
  showToast("🔄 تم تحديث ومزامنة جميع البثوث");
}

function toggleChat() {
  state.chatVisible = !state.chatVisible;
  const stage = document.getElementById("stage");
  const chatBox = document.getElementById("chatBox");
  const btn = document.getElementById("toggleChatBtn");
  if (stage) stage.classList.toggle("no-chat", !state.chatVisible);
  if (chatBox) chatBox.style.display = state.chatVisible ? "flex" : "none";
  if (btn) btn.textContent = state.chatVisible ? t("btn_hide_chat") : t("btn_show_chat");
}

function toggleTheater() {
  document.body.classList.toggle("theater");
}

function updateChatForChannel(slug) {
  slug = sanitizeSlug(slug);
  if (!slug) return;
  state.activeChatChannel = slug;

  const framesWrap = document.getElementById("chatFrames");
  const tabsWrap = document.getElementById("chatTabs");
  const emptyEl = document.getElementById("chatEmpty");
  if (!framesWrap || !tabsWrap) return;

  if (emptyEl) emptyEl.style.display = "none";

  let frameDiv = document.getElementById(`chat-wrap-${slug}`);
  if (!frameDiv) {
    frameDiv = document.createElement("div");
    frameDiv.className = "chat-frame-wrap";
    frameDiv.id = `chat-wrap-${slug}`;
    frameDiv.innerHTML = `<iframe src="https://kick.com/popout/${encodeURIComponent(slug)}/chat" title="Chat ${escapeHtml(slug)}"></iframe>`;
    framesWrap.appendChild(frameDiv);
  }

  document.querySelectorAll(".chat-frame-wrap").forEach((el) => {
    el.classList.toggle("active", el.id === `chat-wrap-${slug}`);
  });

  // Build tabs for all active channels
  const activeChannels = Array.from(new Set(state.slots.map((s) => s.channel).filter(Boolean)));
  tabsWrap.innerHTML = activeChannels.map((ch) => `
    <button class="chat-tab ${ch === slug ? "active" : ""}" onclick="updateChatForChannel('${escapeHtml(ch)}')">💬 ${escapeHtml(ch)}</button>
  `).join("");
}

function setupChatResizer() {
  const resizer = document.getElementById("chatResizer");
  if (!resizer) return;
  let dragging = false;

  resizer.addEventListener("mousedown", () => {
    dragging = true;
    document.body.classList.add("resizing-chat");
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const isRtl = document.documentElement.dir === "rtl";
    const newW = isRtl ? e.clientX - 18 : window.innerWidth - e.clientX - 18;
    const clamped = Math.max(260, Math.min(560, newW));
    state.settings.chatWidth = clamped;
    document.documentElement.style.setProperty("--chat-w", clamped + "px");
  });

  window.addEventListener("mouseup", () => {
    if (dragging) {
      dragging = false;
      document.body.classList.remove("resizing-chat");
      saveSettings();
    }
  });

  resizer.addEventListener("dblclick", () => {
    state.settings.chatWidth = 350;
    document.documentElement.style.setProperty("--chat-w", "350px");
    saveSettings();
  });
}

/* =========================================================
   FAVORITES, HISTORY & SQUADS (MULTI-STREAM GROUPS)
   ========================================================= */
function renderHistoryBar() {
  const bar = document.getElementById("historyBar");
  const chips = document.getElementById("historyChips");
  if (!bar || !chips) return;
  if (!state.history.length) {
    bar.style.display = "none";
    return;
  }
  bar.style.display = "flex";
  chips.innerHTML = state.history.slice(0, 8).map((slug) =>
    `<button class="hist-chip" onclick="openChannelInLive('${escapeHtml(slug)}')">${escapeHtml(slug)}</button>`
  ).join("");
}

function toggleFavorite(slug) {
  slug = sanitizeSlug(slug);
  if (!slug) return;
  if (state.favorites.includes(slug)) {
    state.favorites = state.favorites.filter((x) => x !== slug);
    showToast(`تمت إزالة ${slug} من المفضلة`);
  } else {
    state.favorites.unshift(slug);
    showToast(`تمت إضافة ${slug} إلى المفضلة ❤️`);
  }
  saveFavorites();
  renderFavorites();
  renderTopCreators();
}

function addFavoriteFromRoom() {
  const inp = document.getElementById("favAddInput");
  const slug = sanitizeSlug(inp?.value || "");
  if (!slug) return;
  inp.value = "";
  if (!state.favorites.includes(slug)) {
    state.favorites.unshift(slug);
    saveFavorites();
    fetchKickChannelInfo(slug).then(() => {
      renderFavorites();
      renderHomeLiveCards();
    });
    showToast(`تمت إضافة ${slug} إلى المفضلة ❤️`);
  }
}

function renderFavorites() {
  const list = document.getElementById("favoritesList");
  const countBadge = document.getElementById("liveFavCount");
  if (!list) return;

  const liveCount = state.favorites.filter((s) => state.channelCache[s]?.isLive).length;
  if (countBadge) countBadge.textContent = `(${liveCount}/${state.favorites.length})`;

  if (!state.favorites.length) {
    list.innerHTML = `<div class="empty">${state.lang === "en" ? "No favorite streamers yet." : "لا يوجد ستريمرز في المفضلة بعد."}</div>`;
    return;
  }

  // Sort live channels first
  const sorted = [...state.favorites].sort((a, b) => {
    const la = state.channelCache[a]?.isLive ? 1 : 0;
    const lb = state.channelCache[b]?.isLive ? 1 : 0;
    return lb - la;
  });

  list.innerHTML = sorted.map((slug) => {
    const info = state.channelCache[slug] || { slug, name: slug, isLive: false };
    return `
      <div class="streamer-item ${info.isLive ? "is-live" : ""}">
        <button class="streamer-btn" onclick="openChannelInLive('${escapeHtml(slug)}')">
          <div class="st-avatar-wrap">
            ${info.avatar ? `<img class="st-avatar" src="${escapeHtml(info.avatar)}" alt="">` : `<div class="st-avatar">${slug[0].toUpperCase()}</div>`}
            <span class="live-dot ${info.isLive ? "on" : ""}"></span>
          </div>
          <div class="st-info">
            <span class="st-name">${escapeHtml(info.name)}</span>
            <span class="st-sub ${info.isLive ? "live-txt" : ""}">
              ${info.isLive ? `🔴 ${Number(info.viewers || 0).toLocaleString()} • ${escapeHtml(info.category || "LIVE")}` : (state.lang === "en" ? "Offline" : "غير متصل")}
            </span>
          </div>
        </button>
        <button class="remove-btn" onclick="toggleFavorite('${escapeHtml(slug)}')" title="حذف">✕</button>
      </div>
    `;
  }).join("");
}

function createStreamGroup() {
  const name = prompt(state.lang === "en" ? "Squad name:" : "اسم المجموعة الجديدة:");
  if (!name || !name.trim()) return;
  const raw = prompt(
    state.lang === "en" ? "Enter up to 4 Kick channels separated by commas:" : "اكتب أسماء القنوات مفصولة بفاصلة (حتى 4 قنوات):",
    state.favorites.slice(0, 4).join(", ")
  );
  if (!raw) return;
  const channels = raw.split(",").map(sanitizeSlug).filter(Boolean).slice(0, 4);
  if (!channels.length) return;

  state.groups.push({ id: "grp_" + Date.now(), name: name.trim(), channels });
  saveGroups();
  renderGroups();
  showToast("تم إنشاء المجموعة بنجاح 📁");
}

function launchStreamGroup(id) {
  const grp = state.groups.find((g) => g.id === id);
  if (!grp || !grp.channels.length) return;
  switchRoom("live");
  const count = grp.channels.length;
  setLayout(count === 1 ? 1 : count === 2 ? 2 : 4);
  grp.channels.slice(0, 4).forEach((ch, idx) => loadChannelIntoSlot(idx, ch));
  showToast(`تم تشغيل مجموعة: ${grp.name}`);
}

function deleteStreamGroup(id) {
  state.groups = state.groups.filter((g) => g.id !== id);
  saveGroups();
  renderGroups();
}

function renderGroups() {
  const bar = document.getElementById("groupsBar");
  const quick = document.getElementById("liveGroupsQuick");
  const strip = document.getElementById("liveSquadsStrip");

  const html = state.groups.map((g) => `
    <div class="group-pill">
      <span>📁 ${escapeHtml(g.name)} (${g.channels.length})</span>
      <button onclick="launchStreamGroup('${g.id}')">▶ تشغيل</button>
      <button class="del" onclick="deleteStreamGroup('${g.id}')">✕</button>
    </div>
  `).join("");

  if (bar) bar.innerHTML = html || `<span style="color:var(--muted);font-size:13px">${state.lang === "en" ? "No squads created yet." : "لم يتم إنشاء مجموعات بعد."}</span>`;
  if (quick) quick.innerHTML = html;
  if (strip) strip.style.display = state.groups.length ? "flex" : "none";
}

/* =========================================================
   SCREEN RECORDING, MOMENT MARKERS & AUTO-CLIP
   ========================================================= */
async function toggleRecording() {
  if (state.isRecording) {
    stopRecording();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 60 },
      audio: true
    });
    state.recordStream = stream;
    state.recordedChunks = [];
    state.markers = [];
    state.recordStartTime = Date.now();

    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const rec = new MediaRecorder(stream, { mimeType: mime });
    state.mediaRecorder = rec;

    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) state.recordedChunks.push(e.data);
    };

    rec.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      state.isRecording = false;
      updateRecordingUI();
      if (state.recordedChunks.length) {
        const blob = new Blob(state.recordedChunks, { type: "video/webm" });
        const ch = state.slots[state.activeSlot]?.channel || "Kick";
        openEditorWithBlob(blob, ch);
      }
    };

    stream.getVideoTracks()[0].addEventListener("ended", () => {
      if (state.isRecording) stopRecording();
    });

    rec.start(500);
    state.isRecording = true;
    updateRecordingUI();
    showToast("🔴 بدأ تسجيل الشاشة — اضغط 'لحظة' لتعليم اللقطات المهمة");
  } catch (e) {
    showToast("تم إلغاء مشاركة الشاشة", true);
  }
}

function stopRecording() {
  if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") {
    state.mediaRecorder.stop();
  }
}

function addMomentMarker() {
  if (!state.isRecording) return;
  const sec = Math.max(0, (Date.now() - state.recordStartTime) / 1000);
  state.markers.push(sec);
  showToast(`🚩 تم تعليم لحظة عند ${formatSec(sec)}`);
}

function updateRecordingUI() {
  const btn = document.getElementById("recBtn");
  const markerBtn = document.getElementById("markerBtn");
  const pill = document.getElementById("recPill");
  const pillTxt = document.getElementById("recPillText");

  if (btn) {
    btn.classList.toggle("active", state.isRecording);
    btn.textContent = state.isRecording ? t("btn_stop_record") : t("btn_record");
  }
  if (markerBtn) markerBtn.style.display = state.isRecording ? "inline-flex" : "none";
  if (pill) pill.classList.toggle("on", state.isRecording);
  if (pillTxt) pillTxt.textContent = state.isRecording ? t("status_rec") : t("status_ready");
}

async function toggleAutoClip() {
  if (state.isAutoClipOn) {
    if (state.autoClipRecorder && state.autoClipRecorder.state !== "inactive") state.autoClipRecorder.stop();
    if (state.autoClipStream) state.autoClipStream.getTracks().forEach((tr) => tr.stop());
    state.isAutoClipOn = false;
    updateAutoClipUI();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    state.autoClipStream = stream;
    state.autoClipChunks = [];
    const rec = new MediaRecorder(stream);
    state.autoClipRecorder = rec;

    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        state.autoClipChunks.push({ blob: e.data, ts: Date.now() });
        const maxMs = (state.settings.autoClipSec || 30) * 1000 + 2000;
        const cutoff = Date.now() - maxMs;
        while (state.autoClipChunks.length > 2 && state.autoClipChunks[0].ts < cutoff) {
          state.autoClipChunks.shift();
        }
      }
    };

    stream.getVideoTracks()[0].addEventListener("ended", () => {
      state.isAutoClipOn = false;
      updateAutoClipUI();
    });

    rec.start(1000);
    state.isAutoClipOn = true;
    updateAutoClipUI();
    showToast(`⏺ Auto-Clip يعمل الآن (يحفظ آخر ${state.settings.autoClipSec} ثانية)`);
  } catch (e) {
    showToast("لم يتم تفعيل Auto-Clip", true);
  }
}

function saveAutoClip() {
  if (!state.autoClipChunks.length) return;
  const blob = new Blob(state.autoClipChunks.map((c) => c.blob), { type: "video/webm" });
  const ch = state.slots[state.activeSlot]?.channel || "AutoClip";
  openEditorWithBlob(blob, ch);
}

function changeAutoClipDuration() {
  const val = parseInt(document.getElementById("autoClipDur")?.value || "30", 10);
  state.settings.autoClipSec = val;
  const sSel = document.getElementById("settingsAutoClipDur");
  if (sSel) sSel.value = String(val);
  saveSettings();
}

function syncAutoClipFromSettings(val) {
  const sec = parseInt(val, 10) || 30;
  state.settings.autoClipSec = sec;
  const lSel = document.getElementById("autoClipDur");
  if (lSel) lSel.value = String(sec);
  saveSettings();
}

function updateAutoClipUI() {
  const btn = document.getElementById("autoClipBtn");
  const saveBtn = document.getElementById("saveAutoClipBtn");
  const pill = document.getElementById("recPill");
  const pillTxt = document.getElementById("recPillText");
  if (btn) btn.classList.toggle("active", state.isAutoClipOn);
  if (saveBtn) saveBtn.style.display = state.isAutoClipOn ? "inline-flex" : "none";
  if (pill && !state.isRecording) pill.classList.toggle("auto", state.isAutoClipOn);
  if (pillTxt && !state.isRecording) pillTxt.textContent = state.isAutoClipOn ? t("status_auto") : t("status_ready");
}

function handleVideoUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  openEditorWithBlob(file, file.name.replace(/\.[^.]+$/, ""));
  e.target.value = "";
}

/* =========================================================
   CLIP EDITOR, SOCIAL 9:16 EXPORT & MONTAGE STUDIO
   ========================================================= */
function openEditorWithBlob(blob, channel = "Kick") {
  state.editorBlob = blob;
  state.editorChannel = channel;

  const modal = document.getElementById("editorModal");
  const video = document.getElementById("editorVideo");
  const nameInput = document.getElementById("clipName");
  if (!modal || !video) return;

  if (nameInput) {
    nameInput.value = `${channel} — ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }

  video.src = URL.createObjectURL(blob);
  video.onloadedmetadata = () => {
    const dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 30;
    state.editorDuration = dur;

    const sR = document.getElementById("startRange");
    const eR = document.getElementById("endRange");
    if (sR && eR) {
      sR.max = dur;
      eR.max = dur;
      sR.value = 0;
      eR.value = dur;
      updateTrimUI();
    }
    renderEditorMarkers();
  };

  modal.classList.add("show");
}

function closeEditor() {
  const modal = document.getElementById("editorModal");
  const video = document.getElementById("editorVideo");
  if (video) {
    video.pause();
    video.removeAttribute("src");
  }
  if (modal) modal.classList.remove("show");
}

function updateTrimUI() {
  const sR = document.getElementById("startRange");
  const eR = document.getElementById("endRange");
  const sV = document.getElementById("startVal");
  const eV = document.getElementById("endVal");
  const rangeBar = document.getElementById("trimRange");
  if (!sR || !eR) return;

  let start = parseFloat(sR.value);
  let end = parseFloat(eR.value);
  if (start > end - 0.5) {
    start = Math.max(0, end - 0.5);
    sR.value = start;
  }
  if (sV) sV.textContent = formatSec(start);
  if (eV) eV.textContent = formatSec(end);

  const dur = state.editorDuration || 1;
  if (rangeBar) {
    rangeBar.style.left = (start / dur) * 100 + "%";
    rangeBar.style.width = ((end - start) / dur) * 100 + "%";
  }
}

function nudgeTime(delta) {
  const v = document.getElementById("editorVideo");
  if (v) v.currentTime = Math.max(0, Math.min(state.editorDuration || 999, v.currentTime + delta));
}

function setStartFromPlayhead() {
  const v = document.getElementById("editorVideo");
  const sR = document.getElementById("startRange");
  if (v && sR) {
    sR.value = v.currentTime;
    updateTrimUI();
  }
}

function setEndFromPlayhead() {
  const v = document.getElementById("editorVideo");
  const eR = document.getElementById("endRange");
  if (v && eR) {
    eR.value = v.currentTime;
    updateTrimUI();
  }
}

function onAspectChange() {
  const asp = document.getElementById("exportAspect")?.value;
  const cam = document.getElementById("camCorner");
  if (cam) cam.style.display = asp === "9:16-split" ? "inline-block" : "none";
}

function onSpeedChange() {
  const v = document.getElementById("editorVideo");
  const sp = parseFloat(document.getElementById("clipSpeed")?.value || "1");
  if (v) v.playbackRate = sp;
}

function renderEditorMarkers() {
  const strip = document.getElementById("editorMarkers");
  if (!strip) return;
  if (!state.markers.length) {
    strip.innerHTML = "";
    return;
  }
  strip.innerHTML = state.markers.map((m, idx) =>
    `<button class="marker-pin" onclick="document.getElementById('editorVideo').currentTime=${m}">🚩 ${idx + 1} (${formatSec(m)})</button>`
  ).join("");
}

function previewSegment() {
  const v = document.getElementById("editorVideo");
  const start = parseFloat(document.getElementById("startRange")?.value || "0");
  if (v) {
    v.currentTime = start;
    v.play();
  }
}

function grabHighResFrame() {
  const v = document.getElementById("editorVideo");
  if (!v) return;
  const c = document.createElement("canvas");
  c.width = v.videoWidth || 1280;
  c.height = v.videoHeight || 720;
  c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `QORT_${state.editorChannel || "frame"}_${Date.now()}.png`;
    a.click();
    showToast("📸 تم تحميل الصورة بجودة عالية PNG");
  }, "image/png");
}

function captureVideoThumbnail(videoEl) {
  try {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 180;
    c.getContext("2d").drawImage(videoEl, 0, 0, 320, 180);
    return c.toDataURL("image/jpeg", 0.72);
  } catch (e) {
    return "";
  }
}

async function saveClip(downloadAfter = false) {
  if (!state.editorBlob) return;
  const start = parseFloat(document.getElementById("startRange")?.value || "0");
  const end = parseFloat(document.getElementById("endRange")?.value || String(state.editorDuration || 10));
  const title = (document.getElementById("clipName")?.value || "").trim() || `Clip ${new Date().toLocaleTimeString()}`;
  const v = document.getElementById("editorVideo");
  const thumb = v ? captureVideoThumbnail(v) : "";

  setBusy(true, state.lang === "en" ? "Saving clip to studio..." : "جاري حفظ الكليب في المكتبة...");

  try {
    const clipRecord = {
      id: "clip_" + Date.now(),
      title,
      channel: state.editorChannel || "Kick",
      duration: Math.max(1, Math.round(end - start)),
      size: state.editorBlob.size,
      createdAt: Date.now(),
      thumb,
      blob: state.editorBlob
    };

    await putClipInDB(clipRecord);

    if (downloadAfter) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(state.editorBlob);
      a.download = `${title.replace(/[^\w\u0600-\u06FF-]+/g, "_")}.webm`;
      a.click();
    }

    closeEditor();
    switchRoom("clips");
    showToast("💾 تم حفظ الكليب في الاستوديو بنجاح!");
  } catch (e) {
    showToast("حدث خطأ أثناء حفظ الكليب", true);
  } finally {
    setBusy(false);
  }
}

function renderClips() {
  const grid = document.getElementById("clipsGrid");
  const countEl = document.getElementById("clipsCount");
  const filter = (document.getElementById("clipsFilter")?.value || "").trim().toLowerCase();
  if (!grid) return;

  const filtered = state.clips.filter((c) =>
    !filter || c.title.toLowerCase().includes(filter) || (c.channel || "").toLowerCase().includes(filter)
  );

  const totalMB = (state.clips.reduce((acc, c) => acc + (c.size || 0), 0) / (1024 * 1024)).toFixed(1);
  if (countEl) countEl.textContent = `${state.clips.length} كليب • ${totalMB} MB`;

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty">${state.lang === "en" ? "No clips saved yet. Use Instant DVR Clip or Screen Record in the Live room!" : "لا توجد كليبات محفوظة بعد — استخدم زر 'قص فوري (DVR)' أو 'تسجيل' في غرفة البث."}</div>`;
    return;
  }

  grid.innerHTML = filtered.map((c) => `
    <article class="clip-card">
      <div class="clip-thumb" style="${c.thumb ? `background-image:url('${c.thumb}')` : ""}">
        <span class="clip-ch-badge">${escapeHtml(c.channel || "KICK")}</span>
        <button class="play" onclick="openViewClip('${c.id}')" title="تشغيل">▶</button>
        <span class="clip-dur">${formatSec(c.duration)}</span>
      </div>
      <div class="clip-body">
        <div class="clip-name">${escapeHtml(c.title)}</div>
        <div class="clip-meta">${new Date(c.createdAt).toLocaleDateString()} • ${(c.size / (1024 * 1024)).toFixed(1)} MB</div>
        <div class="clip-actions">
          <button onclick="openViewClip('${c.id}')">👁️</button>
          <button onclick="downloadClipById('${c.id}')">⬇</button>
          <button class="danger" onclick="deleteClipFromDB('${c.id}')">🗑️</button>
        </div>
      </div>
    </article>
  `).join("");
}

function openViewClip(id) {
  const clip = state.clips.find((c) => c.id === id);
  if (!clip) return;
  state.viewedClip = clip;
  document.getElementById("viewTitle").textContent = clip.title;
  const v = document.getElementById("viewVideo");
  v.src = URL.createObjectURL(clip.blob);
  document.getElementById("viewModal").classList.add("show");
  v.play().catch(() => {});
}

function closeView() {
  const v = document.getElementById("viewVideo");
  if (v) {
    v.pause();
    v.removeAttribute("src");
  }
  document.getElementById("viewModal")?.classList.remove("show");
}

function downloadClipById(id) {
  const clip = state.clips.find((c) => c.id === id);
  if (!clip) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(clip.blob);
  a.download = `${clip.title.replace(/[^\w\u0600-\u06FF-]+/g, "_")}.webm`;
  a.click();
}

function downloadViewed() {
  if (state.viewedClip) downloadClipById(state.viewedClip.id);
}

async function shareViewed() {
  if (!state.viewedClip) return;
  const file = new File([state.viewedClip.blob], `${state.viewedClip.title}.webm`, { type: "video/webm" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ title: state.viewedClip.title, files: [file] });
      return;
    } catch (e) {}
  }
  downloadViewed();
}

async function renameViewed() {
  if (!state.viewedClip) return;
  const next = prompt(state.lang === "en" ? "New clip title:" : "الاسم الجديد للكليب:", state.viewedClip.title);
  if (!next || !next.trim()) return;
  state.viewedClip.title = next.trim();
  await putClipInDB(state.viewedClip);
  document.getElementById("viewTitle").textContent = state.viewedClip.title;
  showToast("تم تعديل اسم الكليب");
}

/* Montage Maker */
function openMontageModal() {
  if (state.clips.length < 2) {
    showToast(state.lang === "en" ? "Save at least 2 clips to build a montage" : "تحتاج إلى كليبين على الأقل لإنشاء مونتاج", true);
    return;
  }
  state.montageList = [];
  renderMontageLists();
  document.getElementById("montageModal")?.classList.add("show");
}

function closeMontageModal() {
  document.getElementById("montageModal")?.classList.remove("show");
}

function renderMontageLists() {
  const avail = document.getElementById("montageAvailable");
  const sel = document.getElementById("montageSelected");
  const durEl = document.getElementById("montageTotalDur");
  if (!avail || !sel) return;

  avail.innerHTML = state.clips.map((c) => `
    <div class="m-row">
      <span class="m-row-title">${escapeHtml(c.title)} (${formatSec(c.duration)})</span>
      <button class="btn primary xs" onclick="addToMontage('${c.id}')">＋</button>
    </div>
  `).join("");

  sel.innerHTML = state.montageList.map((c, idx) => `
    <div class="m-row">
      <span class="m-row-title">${idx + 1}. ${escapeHtml(c.title)}</span>
      <button class="btn ghost xs" onclick="removeFromMontage(${idx})">✕</button>
    </div>
  `).join("") || `<div style="color:var(--muted);font-size:12px">اختر كليبات من القائمة</div>`;

  const total = state.montageList.reduce((acc, c) => acc + (c.duration || 0), 0);
  if (durEl) durEl.textContent = formatSec(total);
}

function addToMontage(id) {
  const clip = state.clips.find((c) => c.id === id);
  if (clip) {
    state.montageList.push(clip);
    renderMontageLists();
  }
}

function removeFromMontage(idx) {
  state.montageList.splice(idx, 1);
  renderMontageLists();
}

async function buildMontage() {
  if (state.montageList.length < 2) {
    showToast("اختر كليبين على الأقل للدمج", true);
    return;
  }
  setBusy(true, "جاري دمج الكليبات...");
  try {
    const mergedBlob = new Blob(state.montageList.map((c) => c.blob), { type: "video/webm" });
    const title = (document.getElementById("montageTitle")?.value || "").trim() || `QORT Montage ${new Date().toLocaleDateString()}`;
    const totalDur = state.montageList.reduce((acc, c) => acc + (c.duration || 0), 0);
    await putClipInDB({
      id: "montage_" + Date.now(),
      title,
      channel: "Montage",
      duration: totalDur,
      size: mergedBlob.size,
      createdAt: Date.now(),
      thumb: state.montageList[0]?.thumb || "",
      blob: mergedBlob
    });
    closeMontageModal();
    showToast("✨ تم دمج وحفظ المونتاج بنجاح!");
  } finally {
    setBusy(false);
  }
}

/* =========================================================
   STATS, NOTIFICATIONS, HOTKEYS, BACKUP & PWA
   ========================================================= */
function startWatchTimeTracker() {
  setInterval(() => {
    const activeCh = state.slots[state.activeSlot]?.channel;
    if (state.room === "live" && activeCh && !document.hidden) {
      state.stats.totalSeconds = (state.stats.totalSeconds || 0) + 5;
      state.stats.byChannel[activeCh] = (state.stats.byChannel[activeCh] || 0) + 5;
      saveStats();
    }
  }, 5000);
}

function updateStatsUI() {
  const mins = Math.floor((state.stats.totalSeconds || 0) / 60);
  const wEl = document.getElementById("statTotalWatch");
  const cEl = document.getElementById("statClipsCount");
  const dEl = document.getElementById("statClipsDur");
  const topEl = document.getElementById("topWatchedList");

  if (wEl) wEl.textContent = state.lang === "en" ? `${mins} min` : `${mins} دقيقة`;
  if (cEl) cEl.textContent = String(state.clips.length);
  const totalClipSec = state.clips.reduce((a, c) => a + (c.duration || 0), 0);
  if (dEl) dEl.textContent = formatSec(totalClipSec);

  if (topEl) {
    const entries = Object.entries(state.stats.byChannel || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (!entries.length) {
      topEl.innerHTML = `<div style="color:var(--muted);font-size:13px">${state.lang === "en" ? "No watch history recorded yet." : "لم يتم تسجيل دقائق مشاهدة بعد."}</div>`;
      return;
    }
    const maxSec = entries[0][1] || 1;
    topEl.innerHTML = entries.map(([ch, sec]) => `
      <div class="top-st-row">
        <div class="top-st-head">
          <span>${escapeHtml(ch)}</span>
          <span style="color:var(--accent)">${Math.max(1, Math.round(sec / 60))} ${state.lang === "en" ? "min" : "دقيقة"}</span>
        </div>
        <div class="top-st-bar"><div class="top-st-fill" style="width:${Math.round((sec / maxSec) * 100)}%"></div></div>
      </div>
    `).join("");
  }
}

function resetWatchStats() {
  state.stats = { totalSeconds: 0, byChannel: {} };
  saveStats();
  updateStatsUI();
  showToast("تم تصفير الإحصائيات");
}

async function toggleNotifications() {
  if (!("Notification" in window)) {
    showToast("المتصفح لا يدعم الإشعارات", true);
    return;
  }
  if (Notification.permission !== "granted") {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      showToast("تم رفض إذن الإشعارات", true);
      return;
    }
  }
  state.settings.notifications = !state.settings.notifications;
  saveSettings();
  const btn = document.getElementById("notifBtn");
  if (btn) btn.classList.toggle("active", state.settings.notifications);
  showToast(state.settings.notifications ? "🔔 تم تفعيل إشعارات البث المباشر" : "تم إيقاف الإشعارات");
}

function renderHotkeys() {
  const list = document.getElementById("hotkeysList");
  if (!list) return;
  list.innerHTML = Object.entries(state.keybinds).map(([key, obj]) => `
    <div class="hk-item ${state.listeningHotkey === key ? "listening" : ""}">
      <span>${state.lang === "en" ? obj.labelEn : obj.labelAr}</span>
      <div style="display:flex;align-items:center;gap:8px">
        <kbd>${escapeHtml(obj.code)}</kbd>
        <button class="btn ghost xs" onclick="listenForHotkey('${key}')">${state.listeningHotkey === key ? "..." : "تغيير"}</button>
      </div>
    </div>
  `).join("");
}

function listenForHotkey(key) {
  state.listeningHotkey = key;
  renderHotkeys();
}

function resetKeybinds() {
  state.keybinds = JSON.parse(JSON.stringify(DEFAULT_KEYBINDS));
  localStorage.setItem(STORAGE_KEYS.KEYBINDS, JSON.stringify(state.keybinds));
  renderHotkeys();
  showToast("تمت استعادة الاختصارات الافتراضية");
}

function setupGlobalHotkeys() {
  document.addEventListener("keydown", (e) => {
    if (state.listeningHotkey) {
      e.preventDefault();
      state.keybinds[state.listeningHotkey].code = e.code;
      state.listeningHotkey = null;
      localStorage.setItem(STORAGE_KEYS.KEYBINDS, JSON.stringify(state.keybinds));
      renderHotkeys();
      return;
    }

    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (e.key === "Escape" && document.body.classList.contains("theater")) {
      toggleTheater();
      return;
    }

    const kb = state.keybinds;
    if (e.code === kb.toggleChat.code) toggleChat();
    else if (e.code === kb.toggleTheater.code) toggleTheater();
    else if (e.code === kb.directClip.code) captureDirectHlsDvrClip();
    else if (e.code === kb.addMarker.code) addMomentMarker();
    else if (e.code === kb.togglePiP.code) toggleActivePiP();
    else if (e.code === kb.layout1.code) setLayout(1);
    else if (e.code === kb.layout2.code) setLayout(2);
    else if (e.code === kb.layout4.code) setLayout(4);
  });
}

function exportBackup() {
  const payload = {
    app: "QORT Pro",
    exportedAt: new Date().toISOString(),
    favorites: state.favorites,
    groups: state.groups,
    profile: state.profile,
    settings: state.settings,
    keybinds: state.keybinds
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `QORT_Pro_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast("⬇ تم تصدير ملف النسخة الاحتياطية JSON");
}

function importBackup(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (Array.isArray(data.favorites)) state.favorites = data.favorites;
      if (Array.isArray(data.groups)) state.groups = data.groups;
      if (data.profile) state.profile = { ...state.profile, ...data.profile };
      if (data.settings) state.settings = { ...state.settings, ...data.settings };
      saveFavorites();
      saveGroups();
      saveSettings();
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state.profile));
      applyAppearance();
      updateProfileUI();
      renderFavorites();
      renderGroups();
      showToast("⬆ تم استيراد النسخة الاحتياطية بنجاح!");
    } catch (err) {
      showToast("ملف JSON غير صالح", true);
    }
  };
  reader.readAsText(file);
  e.target.value = "";
}

function setupPWA() {
  const manifest = {
    name: "QORT Pro — Kick Multi-Stream & Clip Studio",
    short_name: "QORT Pro",
    start_url: "./",
    display: "standalone",
    background_color: "#0b0e0f",
    theme_color: "#0b0e0f",
    icons: [
      {
        src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%230b0e0f'/><text x='50' y='68' font-size='58' font-weight='900' text-anchor='middle' fill='%2353fc18'>Q</text></svg>",
        sizes: "192x192",
        type: "image/svg+xml"
      }
    ]
  };
  const manifestLink = document.getElementById("pwaManifest");
  if (manifestLink) {
    manifestLink.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/json" }));
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredPwaPrompt = e;
    document.querySelectorAll(".pwa-install-trigger").forEach((b) => (b.style.display = "inline-flex"));
  });
}

async function installPWA() {
  if (state.deferredPwaPrompt) {
    state.deferredPwaPrompt.prompt();
    await state.deferredPwaPrompt.userChoice;
    state.deferredPwaPrompt = null;
    document.querySelectorAll(".pwa-install-trigger").forEach((b) => (b.style.display = "none"));
  } else {
    showToast(
      state.lang === "en"
        ? "Use your browser menu → 'Add to Home Screen' / 'Install App'"
        : "من قائمة المتصفح اضغط على 'تثبيت التطبيق' أو 'إضافة إلى الشاشة الرئيسية'"
    );
  }
}

/* =========================================================
   BOOT INITIALIZATION
   ========================================================= */
document.addEventListener("DOMContentLoaded", async () => {
  loadSavedState();
  applyAppearance();
  applyLanguage();
  setupPWA();
  setupSearchAutocomplete();
  setupChatResizer();
  setupGlobalHotkeys();

  document.getElementById("startRange")?.addEventListener("input", updateTrimUI);
  document.getElementById("endRange")?.addEventListener("input", updateTrimUI);

  renderHistoryBar();
  renderGroups();
  renderTopCreators();
  renderFavorites();
  setLayout(1);

  initGoogleAuth();
  await initIndexedDB();
  startWatchTimeTracker();

  refreshAllStatuses(false);
  loadDiscoveryStreams(false);
  setInterval(() => refreshAllStatuses(false), 60000);
});
