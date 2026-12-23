/* ==========================================================================
   birthdays — v1.2.0
   Local-first birthday tracker. Vanilla JS, data persisted in localStorage.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- Constants ---------- */
  const VERSION = '1.2.0';
  const BACKUP_STALE_DAYS = 14;
  const KEYS = {
    people: 'bt:people:v1',
    theme: 'bt:theme',
    view: 'bt:view',
    sort: 'bt:sort',
    tzMode: 'bt:tzMode',
    sound: 'bt:sound',
    lastExportAt: 'bt:lastExportAt',
    lastModifiedAt: 'bt:lastModifiedAt',
  };

  // Tactile Web Audio micro-sound parameters (zero external audio files).
  const SOUND = {
    noiseBufferMs: 30,
    hoverFreq: 3800,
    hoverQ: 1.3,
    hoverGain: 0.55,
    hoverMs: 14,
    hoverBodyStartFreq: 1800,
    hoverBodyEndFreq: 680,
    hoverBodyGain: 0.1,
    hoverBodyMs: 10,
    hoverThrottleMs: 50,
    clickSnapFreq: 3000,
    clickSnapQ: 1.2,
    clickSnapGain: 0.95,
    clickSnapMs: 16,
    clickBodyStartFreq: 1150,
    clickBodyEndFreq: 160,
    clickBodyGain: 0.35,
    clickBodyMs: 22,
    clickBodyType: 'triangle',
  };

  const CIRCLES = {
    family:  { title: 'family',  label: 'family / relatives', short: 'fam' },
    friends: { title: 'friends', label: 'friends',            short: 'frn' },
    online:  { title: 'online',  label: 'online friends',     short: 'onl' },
  };
  const CIRCLE_IDS = Object.keys(CIRCLES);

  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
    'august', 'september', 'october', 'november', 'december'];
  const MON = MONTHS.map((m) => m.slice(0, 3));
  const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const ZODIAC_CUTOFFS = [
    [19, 'capricorn', 'aquarius'],
    [18, 'aquarius', 'pisces'],
    [20, 'pisces', 'aries'],
    [19, 'aries', 'taurus'],
    [20, 'taurus', 'gemini'],
    [20, 'gemini', 'cancer'],
    [22, 'cancer', 'leo'],
    [22, 'leo', 'virgo'],
    [22, 'virgo', 'libra'],
    [22, 'libra', 'scorpio'],
    [21, 'scorpio', 'sagittarius'],
    [21, 'sagittarius', 'capricorn'],
  ];

  const MILESTONE_NAMES = {
    1: 'first birthday',
    10: 'double digits',
    13: 'teenager',
    16: 'sweet sixteen',
    18: 'adulthood',
    21: 'twenty-one',
    25: 'quarter century',
    50: 'half century',
    75: 'three-quarter century',
    100: 'centennial',
  };

  const PLATFORMS = ['Discord', 'Roblox', 'Steam', 'Minecraft', 'Twitch', 'Instagram',
    'X / Twitter', 'Reddit', 'TikTok', 'YouTube', 'Xbox', 'PlayStation', 'Valorant'];

  const SOCIAL_PLATFORMS = [
    { key: 'discord', label: 'discord', title: 'Discord', field: 'socialDiscord', placeholder: 'https://discord.com/users/…' },
    { key: 'instagram', label: 'instagram', title: 'Instagram', field: 'socialInstagram', placeholder: 'https://instagram.com/…' },
    { key: 'tiktok', label: 'tiktok', title: 'TikTok', field: 'socialTiktok', placeholder: 'https://tiktok.com/@…' },
  ];

  // Default IANA timezone per ISO 3166-1 alpha-2 country code so Intl handles DST automatically.
  const COUNTRY_TZ = {
    AD: 'Europe/Andorra', AE: 'Asia/Dubai', AF: 'Asia/Kabul', AG: 'America/Antigua', AI: 'America/Anguilla',
    AL: 'Europe/Tirane', AM: 'Asia/Yerevan', AO: 'Africa/Luanda', AQ: 'Antarctica/McMurdo', AR: 'America/Argentina/Buenos_Aires',
    AS: 'Pacific/Pago_Pago', AT: 'Europe/Vienna', AU: 'Australia/Sydney', AW: 'America/Aruba', AX: 'Europe/Mariehamn',
    AZ: 'Asia/Baku', BA: 'Europe/Sarajevo', BB: 'America/Barbados', BD: 'Asia/Dhaka', BE: 'Europe/Brussels',
    BF: 'Africa/Ouagadougou', BG: 'Europe/Sofia', BH: 'Asia/Bahrain', BI: 'Africa/Bujumbura', BJ: 'Africa/Porto-Novo',
    BL: 'America/St_Barthelemy', BM: 'Atlantic/Bermuda', BN: 'Asia/Brunei', BO: 'America/La_Paz', BQ: 'America/Kralendijk',
    BR: 'America/Sao_Paulo', BS: 'America/Nassau', BT: 'Asia/Thimphu', BV: 'UTC', BW: 'Africa/Gaborone',
    BY: 'Europe/Minsk', BZ: 'America/Belize', CA: 'America/Toronto', CC: 'Indian/Cocos', CD: 'Africa/Kinshasa',
    CF: 'Africa/Bangui', CG: 'Africa/Brazzaville', CH: 'Europe/Zurich', CI: 'Africa/Abidjan', CK: 'Pacific/Rarotonga',
    CL: 'America/Santiago', CM: 'Africa/Douala', CN: 'Asia/Shanghai', CO: 'America/Bogota', CR: 'America/Costa_Rica',
    CU: 'America/Havana', CV: 'Atlantic/Cape_Verde', CW: 'America/Curacao', CX: 'Indian/Christmas', CY: 'Asia/Nicosia',
    CZ: 'Europe/Prague', DE: 'Europe/Berlin', DJ: 'Africa/Djibouti', DK: 'Europe/Copenhagen', DM: 'America/Dominica',
    DO: 'America/Santo_Domingo', DZ: 'Africa/Algiers', EC: 'America/Guayaquil', EE: 'Europe/Tallinn', EG: 'Africa/Cairo',
    EH: 'Africa/El_Aaiun', ER: 'Africa/Asmara', ES: 'Europe/Madrid', ET: 'Africa/Addis_Ababa', FI: 'Europe/Helsinki',
    FJ: 'Pacific/Fiji', FK: 'Atlantic/Stanley', FM: 'Pacific/Pohnpei', FO: 'Atlantic/Faroe', FR: 'Europe/Paris',
    GA: 'Africa/Libreville', GB: 'Europe/London', GD: 'America/Grenada', GE: 'Asia/Tbilisi', GF: 'America/Cayenne',
    GG: 'Europe/Guernsey', GH: 'Africa/Accra', GI: 'Europe/Gibraltar', GL: 'America/Nuuk', GM: 'Africa/Banjul',
    GN: 'Africa/Conakry', GP: 'America/Guadeloupe', GQ: 'Africa/Malabo', GR: 'Europe/Athens', GS: 'Atlantic/South_Georgia',
    GT: 'America/Guatemala', GU: 'Pacific/Guam', GW: 'Africa/Bissau', GY: 'America/Guyana', HK: 'Asia/Hong_Kong',
    HM: 'Indian/Kerguelen', HN: 'America/Tegucigalpa', HR: 'Europe/Zagreb', HT: 'America/Port-au-Prince', HU: 'Europe/Budapest',
    ID: 'Asia/Jakarta', IE: 'Europe/Dublin', IL: 'Asia/Jerusalem', IM: 'Europe/Isle_of_Man', IN: 'Asia/Kolkata',
    IO: 'Indian/Chagos', IQ: 'Asia/Baghdad', IR: 'Asia/Tehran', IS: 'Atlantic/Reykjavik', IT: 'Europe/Rome',
    JE: 'Europe/Jersey', JM: 'America/Jamaica', JO: 'Asia/Amman', JP: 'Asia/Tokyo', KE: 'Africa/Nairobi',
    KG: 'Asia/Bishkek', KH: 'Asia/Phnom_Penh', KI: 'Pacific/Tarawa', KM: 'Indian/Comoro', KN: 'America/St_Kitts',
    KP: 'Asia/Pyongyang', KR: 'Asia/Seoul', KW: 'Asia/Kuwait', KY: 'America/Cayman', KZ: 'Asia/Almaty',
    LA: 'Asia/Vientiane', LB: 'Asia/Beirut', LC: 'America/St_Lucia', LI: 'Europe/Vaduz', LK: 'Asia/Colombo',
    LR: 'Africa/Monrovia', LS: 'Africa/Maseru', LT: 'Europe/Vilnius', LU: 'Europe/Luxembourg', LV: 'Europe/Riga',
    LY: 'Africa/Tripoli', MA: 'Africa/Casablanca', MC: 'Europe/Monaco', MD: 'Europe/Chisinau', ME: 'Europe/Podgorica',
    MF: 'America/Marigot', MG: 'Indian/Antananarivo', MH: 'Pacific/Majuro', MK: 'Europe/Skopje', ML: 'Africa/Bamako',
    MM: 'Asia/Yangon', MN: 'Asia/Ulaanbaatar', MO: 'Asia/Macau', MP: 'Pacific/Saipan', MQ: 'America/Martinique',
    MR: 'Africa/Nouakchott', MS: 'America/Montserrat', MT: 'Europe/Malta', MU: 'Indian/Mauritius', MV: 'Indian/Maldives',
    MW: 'Africa/Blantyre', MX: 'America/Mexico_City', MY: 'Asia/Kuala_Lumpur', MZ: 'Africa/Maputo', NA: 'Africa/Windhoek',
    NC: 'Pacific/Noumea', NE: 'Africa/Niamey', NF: 'Pacific/Norfolk', NG: 'Africa/Lagos', NI: 'America/Managua',
    NL: 'Europe/Amsterdam', NO: 'Europe/Oslo', NP: 'Asia/Kathmandu', NR: 'Pacific/Nauru', NU: 'Pacific/Niue',
    NZ: 'Pacific/Auckland', OM: 'Asia/Muscat', PA: 'America/Panama', PE: 'America/Lima', PF: 'Pacific/Tahiti',
    PG: 'Pacific/Port_Moresby', PH: 'Asia/Manila', PK: 'Asia/Karachi', PL: 'Europe/Warsaw', PM: 'America/Miquelon',
    PN: 'Pacific/Pitcairn', PR: 'America/Puerto_Rico', PS: 'Asia/Hebron', PT: 'Europe/Lisbon', PW: 'Pacific/Palau',
    PY: 'America/Asuncion', QA: 'Asia/Qatar', RE: 'Indian/Reunion', RO: 'Europe/Bucharest', RS: 'Europe/Belgrade',
    RU: 'Europe/Moscow', RW: 'Africa/Kigali', SA: 'Asia/Riyadh', SB: 'Pacific/Guadalcanal', SC: 'Indian/Mahe',
    SD: 'Africa/Khartoum', SE: 'Europe/Stockholm', SG: 'Asia/Singapore', SH: 'Atlantic/St_Helena', SI: 'Europe/Ljubljana',
    SJ: 'Arctic/Longyearbyen', SK: 'Europe/Bratislava', SL: 'Africa/Freetown', SM: 'Europe/San_Marino', SN: 'Africa/Dakar',
    SO: 'Africa/Mogadishu', SR: 'America/Paramaribo', SS: 'Africa/Juba', ST: 'Africa/Sao_Tome', SV: 'America/El_Salvador',
    SX: 'America/Lower_Princes', SY: 'Asia/Damascus', SZ: 'Africa/Mbabane', TC: 'America/Grand_Turk', TD: 'Africa/Ndjamena',
    TF: 'Indian/Kerguelen', TG: 'Africa/Lome', TH: 'Asia/Bangkok', TJ: 'Asia/Dushanbe', TK: 'Pacific/Fakaofo',
    TL: 'Asia/Dili', TM: 'Asia/Ashgabat', TN: 'Africa/Tunis', TO: 'Pacific/Tongatapu', TR: 'Europe/Istanbul',
    TT: 'America/Port_of_Spain', TV: 'Pacific/Funafuti', TW: 'Asia/Taipei', TZ: 'Africa/Dar_es_Salaam', UA: 'Europe/Kyiv',
    UG: 'Africa/Kampala', UM: 'Pacific/Midway', US: 'America/New_York', UY: 'America/Montevideo', UZ: 'Asia/Tashkent',
    VA: 'Europe/Vatican', VC: 'America/St_Vincent', VE: 'America/Caracas', VG: 'America/Tortola', VI: 'America/St_Thomas',
    VN: 'Asia/Ho_Chi_Minh', VU: 'Pacific/Efate', WF: 'Pacific/Wallis', WS: 'Pacific/Apia', XK: 'Europe/Belgrade',
    YE: 'Asia/Aden', YT: 'Indian/Mayotte', ZA: 'Africa/Johannesburg', ZM: 'Africa/Lusaka', ZW: 'Africa/Harare',
  };

  const IANA_ZONES = (() => {
    try {
      if (typeof Intl.supportedValuesOf === 'function') return Intl.supportedValuesOf('timeZone');
    } catch { /* fall through */ }
    return Array.from(new Set(['UTC', ...Object.values(COUNTRY_TZ)])).sort();
  })();

  const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const pad2 = (n) => String(n).padStart(2, '0');
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const uid = () => (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

  /* ---------- Countries & flags ---------- */
  const COUNTRY_CODES = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ '
    + 'BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH '
    + 'ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL '
    + 'IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME '
    + 'MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH '
    + 'PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC '
    + 'TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW')
    .split(' ');
  const COUNTRY_SET = new Set(COUNTRY_CODES);
  const regionNames = (() => {
    try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; }
  })();
  const countryName = (code) => {
    if (!code) return '';
    try { return (regionNames && regionNames.of(code)) || code; } catch { return code; }
  };
  const COUNTRIES = COUNTRY_CODES
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const COUNTRY_ALIASES = {
    UK: 'GB', USA: 'US', UAE: 'AE', KOREA: 'KR', 'SOUTH KOREA': 'KR',
    HOLLAND: 'NL', PHILIPPINES: 'PH', PINAS: 'PH', AMERICA: 'US', BRITAIN: 'GB', ENGLAND: 'GB',
  };
  // Two regional-indicator symbols → flag emoji, drawn by the bundled Twemoji flag font.
  const flagEmoji = (code) => (/^[A-Z]{2}$/.test(code || '')
    ? String.fromCodePoint(...[...code].map((c) => 0x1F1E6 + c.charCodeAt(0) - 65))
    : '');
  function flagHtml(code, cls = '') {
    if (!code) return '';
    const name = countryName(code);
    return `<span class="flag${cls ? ` ${cls}` : ''}" role="img" aria-label="${esc(name)}" title="${esc(name)}">${flagEmoji(code)}</span>`;
  }
  const personCountry = (p) => (p.circle === 'online' && p.onlineMeta ? p.onlineMeta.country || '' : '');

  function searchCountries(rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q) return COUNTRIES;
    const upper = q.toUpperCase();
    const aliasCode = COUNTRY_ALIASES[upper] || '';
    const exact = [];
    const prefix = [];
    const contains = [];
    for (const item of COUNTRIES) {
      const n = item.name.toLowerCase();
      const c = item.code.toLowerCase();
      if (c === q || item.code === aliasCode || n === q) exact.push(item);
      else if (n.startsWith(q) || c.startsWith(q)) prefix.push(item);
      else if (n.includes(q)) contains.push(item);
    }
    return [...exact, ...prefix, ...contains];
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');

  /* ---------- Tactile UI Micro-Sounds (Web Audio API) ---------- */
  const INTERACTIVE_SEL = 'button, a[href], select, .nav-item, .card, .feature, .entry, .month-item, .tag-btn, .country-opt, .seg > label';
  let audioCtx = null;
  let noiseBuffer = null;
  let soundEnabled = true;
  let lastHoveredEl = null;
  let lastHoverAt = 0;

  const canPlaySound = () => soundEnabled && !reduceMotion.matches;

  function getNoiseBuffer(ctx) {
    if (noiseBuffer) return noiseBuffer;
    try {
      const len = Math.max(1, Math.floor((ctx.sampleRate * SOUND.noiseBufferMs) / 1000));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      noiseBuffer = buf;
    } catch {
      return null;
    }
    return noiseBuffer;
  }

  function ensureAudio(unlock = false) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctor();
        getNoiseBuffer(audioCtx);
      } catch {
        return null;
      }
    }
    if (unlock && audioCtx.state === 'suspended') {
      try { audioCtx.resume().catch(() => {}); } catch { /* ignore */ }
    }
    return audioCtx;
  }

  function playNoiseBurst(ctx, now, { freq, q, gain, ms }) {
    const buf = getNoiseBuffer(ctx);
    if (!buf) return;
    const dur = ms / 1000;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    src.buffer = buf;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.0005);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.004);
    src.onended = () => { src.disconnect(); filter.disconnect(); amp.disconnect(); };
  }

  function playBodyTone(ctx, now, { startFreq, endFreq, gain, ms, type = 'triangle' }) {
    const dur = ms / 1000;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.0005);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.004);
    osc.onended = () => { osc.disconnect(); amp.disconnect(); };
  }

  function synthHover(ctx) {
    try {
      const now = ctx.currentTime;
      playNoiseBurst(ctx, now, {
        freq: SOUND.hoverFreq,
        q: SOUND.hoverQ,
        gain: SOUND.hoverGain,
        ms: SOUND.hoverMs,
      });
      playBodyTone(ctx, now, {
        startFreq: SOUND.hoverBodyStartFreq,
        endFreq: SOUND.hoverBodyEndFreq,
        gain: SOUND.hoverBodyGain,
        ms: SOUND.hoverBodyMs,
        type: 'triangle',
      });
    } catch { /* ignore autoplay/audio errors */ }
  }

  function synthClick(ctx) {
    try {
      const now = ctx.currentTime;
      // Layer 1: crisp bandpass noise snap transient
      playNoiseBurst(ctx, now, {
        freq: SOUND.clickSnapFreq,
        q: SOUND.clickSnapQ,
        gain: SOUND.clickSnapGain,
        ms: SOUND.clickSnapMs,
      });
      // Layer 2: short triangle body drop for physical clack weight
      playBodyTone(ctx, now, {
        startFreq: SOUND.clickBodyStartFreq,
        endFreq: SOUND.clickBodyEndFreq,
        gain: SOUND.clickBodyGain,
        ms: SOUND.clickBodyMs,
        type: SOUND.clickBodyType,
      });
    } catch { /* ignore autoplay/audio errors */ }
  }

  function playHover() {
    if (!canPlaySound()) return;
    if (!audioCtx || audioCtx.state !== 'running') return;
    synthHover(audioCtx);
  }

  function playClick() {
    if (!canPlaySound()) return;
    const ctx = ensureAudio(true);
    if (!ctx) return;
    if (ctx.state === 'running') {
      synthClick(ctx);
    } else if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (canPlaySound()) synthClick(ctx);
      }).catch(() => {});
    }
  }

  function interactiveTarget(node) {
    if (!node || typeof node.closest !== 'function') return null;
    const raw = node.closest(INTERACTIVE_SEL);
    if (!raw) return null;
    const el = raw.classList.contains('stretch-btn') ? (raw.closest('.card, .feature, .entry') || raw) : raw;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.matches(':disabled')) return null;
    return el;
  }

  function syncSoundButtons() {
    $$('[data-action="toggle-sound"]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(soundEnabled));
      if (btn.classList.contains('sound-icon-btn')) {
        btn.classList.toggle('is-muted', !soundEnabled);
        btn.setAttribute('aria-label', soundEnabled ? 'mute UI sounds' : 'unmute UI sounds');
        btn.setAttribute('title', soundEnabled ? 'sound: on' : 'sound: off');
      } else {
        btn.textContent = soundEnabled ? 'sound: on' : 'sound: off';
      }
    });
  }

  const unlockAudio = () => {
    if (!canPlaySound()) return;
    if (audioCtx && audioCtx.state === 'running') return;
    ensureAudio(true);
  };
  document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  document.addEventListener('keydown', unlockAudio, { capture: true, passive: true });

  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const el = interactiveTarget(e.target);
    if (!el) { lastHoveredEl = null; return; }
    if (el === lastHoveredEl) return;
    lastHoveredEl = el;
    const now = performance.now();
    if (now - lastHoverAt < SOUND.hoverThrottleMs) return;
    lastHoverAt = now;
    playHover();
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    if (lastHoveredEl && (!e.relatedTarget || !lastHoveredEl.contains(e.relatedTarget))) {
      lastHoveredEl = null;
    }
  }, { passive: true });

  document.addEventListener('click', (e) => {
    const el = interactiveTarget(e.target);
    if (!el || el.closest('[data-action="toggle-sound"]')) return;
    playClick();
  }, true);

  const store = {
    get(key, fallback = null) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); return true; } catch { return false; }
    },
  };

  function probeStorage() {
    try {
      const k = '__bt_probe__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  }

  let storageAvailable = probeStorage();
  let corruptedRaw = null;

  function parseIsoMs(raw) {
    if (!raw) return null;
    const ms = Date.parse(raw);
    return Number.isFinite(ms) ? ms : null;
  }

  function updateBackupStatus() {
    const el = $('#backupStatus');
    if (!el) return;
    if (!storageAvailable || corruptedRaw !== null || !state || !state.people.length) {
      el.hidden = true;
      el.classList.remove('is-nudge');
      el.textContent = '';
      return;
    }
    const lastExportMs = parseIsoMs(store.get(KEYS.lastExportAt));
    const lastModMs = parseIsoMs(store.get(KEYS.lastModifiedAt));
    const ageDays = lastExportMs !== null
      ? Math.max(0, Math.floor((Date.now() - lastExportMs) / 86400000))
      : null;
    const changed = lastExportMs === null || (lastModMs !== null && lastModMs > lastExportMs);
    const stale = ageDays !== null && ageDays >= BACKUP_STALE_DAYS;

    el.hidden = false;
    if (lastExportMs === null) {
      el.classList.add('is-nudge');
      el.innerHTML = 'not backed up · <button class="backup-link" type="button" data-action="export">export ↗</button>';
    } else if (changed && stale) {
      el.classList.add('is-nudge');
      el.innerHTML = `backup ${ageDays}d ago · <button class="backup-link" type="button" data-action="export">export ↗</button>`;
    } else if (changed) {
      el.classList.add('is-nudge');
      el.innerHTML = 'unsaved backup · <button class="backup-link" type="button" data-action="export">export ↗</button>';
    } else if (stale) {
      el.classList.remove('is-nudge');
      el.innerHTML = `backed up ${ageDays}d ago · <button class="backup-link" type="button" data-action="export">export ↗</button>`;
    } else {
      el.classList.remove('is-nudge');
      el.textContent = ageDays === 0 ? 'backed up today' : `backed up ${ageDays}d ago`;
    }
  }

  function updateStorageStatus() {
    const status = $('#storageStatus');
    const wrap = $('#storageStatusWrap');
    if (!status) return;
    if (!storageAvailable) {
      status.textContent = 'storage unavailable';
      if (wrap) wrap.classList.add('is-warn');
    } else if (corruptedRaw !== null) {
      status.textContent = 'storage error';
      if (wrap) wrap.classList.add('is-warn');
    } else {
      status.textContent = 'saved locally';
      if (wrap) wrap.classList.remove('is-warn');
    }
    updateBackupStatus();
  }

  /* ---------- Dates & IANA Timezones ---------- */
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  // year null → leap year so Feb 29 is allowed when the birth year is unknown
  const daysInMonth = (m, y) => new Date(y ?? 2000, m, 0).getDate();
  const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000);

  const tzValidCache = new Map();
  function isValidIana(tz) {
    const raw = String(tz || '').trim();
    if (!raw || (!raw.includes('/') && raw !== 'UTC' && raw !== 'GMT')) return false;
    if (tzValidCache.has(raw)) return tzValidCache.get(raw);
    let ok = false;
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: raw });
      ok = true;
    } catch { ok = false; }
    tzValidCache.set(raw, ok);
    return ok;
  }

  function personTimeZone(p) {
    if (!p || p.circle !== 'online') return null;
    const om = p.onlineMeta || {};
    const raw = String(om.timezone || '').trim();
    if (isValidIana(raw)) return raw;
    const cc = om.country;
    const def = cc ? COUNTRY_TZ[cc] : '';
    return def && isValidIana(def) ? def : null;
  }

  const activeTimeZone = (p) => (state.tzMode === 'their' ? personTimeZone(p) : null);

  const dtfPartsCache = new Map();
  function zonedParts(date, tz) {
    let f = dtfPartsCache.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hourCycle: 'h23',
      });
      dtfPartsCache.set(tz, f);
    }
    const out = {};
    for (const part of f.formatToParts(date)) {
      if (part.type !== 'literal') out[part.type] = Number(part.value);
    }
    if (out.hour === 24) out.hour = 0;
    return out;
  }

  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function todayYmd(now = new Date(), tz = null) {
    if (!tz) return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
    const p = zonedParts(now, tz);
    return { year: p.year, month: p.month, day: p.day };
  }

  // Exact UTC epoch ms for 00:00:00 of (year, month, day) in IANA tz (or local time if !tz).
  function midnightMs(year, month, day, tz = null) {
    if (!tz) return new Date(year, month - 1, day).getTime();
    const guess = Date.UTC(year, month - 1, day, 0, 0, 0);
    const p1 = zonedParts(new Date(guess), tz);
    const off1 = Date.UTC(p1.year, p1.month - 1, p1.day, p1.hour, p1.minute, p1.second) - guess;
    const t1 = guess - off1;
    const p2 = zonedParts(new Date(t1), tz);
    if (p2.year === year && p2.month === month && p2.day === day && p2.hour === 0 && p2.minute === 0) return t1;
    const off2 = Date.UTC(p2.year, p2.month - 1, p2.day, p2.hour, p2.minute, p2.second) - t1;
    const t2 = guess - off2;
    const p3 = zonedParts(new Date(t2), tz);
    // If 00:00 was skipped by a midnight spring-forward DST jump, t2 falls on the previous day; t1 is the exact day start.
    return (p3.year === year && p3.month === month && p3.day === day) ? t2 : t1;
  }

  const celebratedDay = (p, year) => (p.birthMonth === 2 && p.birthDay === 29 && !isLeap(year) ? 28 : p.birthDay);

  function nextBirthday(p, now = new Date(), tz = activeTimeZone(p)) {
    const t = todayYmd(now, tz);
    const tNum = dayNum(t.year, t.month, t.day);
    let year = t.year;
    let day = celebratedDay(p, year);
    let occNum = dayNum(year, p.birthMonth, day);
    if (occNum < tNum) {
      year += 1;
      day = celebratedDay(p, year);
      occNum = dayNum(year, p.birthMonth, day);
    }
    const days = occNum - tNum;
    const turning = p.birthYear ? year - p.birthYear : null;
    let targetMs;
    if (days === 0) {
      const tom = new Date((tNum + 1) * 86400000);
      targetMs = midnightMs(tom.getUTCFullYear(), tom.getUTCMonth() + 1, tom.getUTCDate(), tz);
    } else {
      targetMs = midnightMs(year, p.birthMonth, day, tz);
    }
    return { year, month: p.birthMonth, day, days, turning, targetMs, tz };
  }

  const compareUpcoming = (a, b) => (
    a.n.days - b.n.days || a.n.targetMs - b.n.targetMs || a.p.name.localeCompare(b.p.name)
  );

  const turningLabel = (n) => {
    if (n.turning === null || n.turning < 0) return null;
    return n.turning === 0 ? 'born today' : `turning ${n.turning}`;
  };

  const countdownLong = (d) => (d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`);
  const countdownShort = (d) => (d === 0 ? 'today' : d === 1 ? 'tmrw' : `${d}d`);
  const shortDate = (p) => `${MON[p.birthMonth - 1]} ${pad2(p.birthDay)}`;

  /* ---------- Zodiac, milestones & birth-date trivia ---------- */
  function zodiacSign(month, day) {
    const row = ZODIAC_CUTOFFS[month - 1];
    if (!row) return '';
    return day <= row[0] ? row[1] : row[2];
  }

  function milestoneCallout(p, n) {
    const t = n.turning;
    if (t === null || t <= 0) return null;
    const named = MILESTONE_NAMES[t] || '';
    const isGolden = t === p.birthDay;
    const isDecade = t >= 20 && t % 10 === 0;
    if (named && isGolden) return `turning ${t} · ${named} · golden`;
    if (named) return `turning ${t} · ${named}`;
    if (isGolden) return `turning ${t} · golden birthday`;
    if (isDecade) return `turning ${t}`;
    return null;
  }

  function daysSinceLastBirthday(p, now = new Date(), tz = activeTimeZone(p)) {
    const t = todayYmd(now, tz);
    const tNum = dayNum(t.year, t.month, t.day);
    let year = t.year;
    let occNum = dayNum(year, p.birthMonth, celebratedDay(p, year));
    if (occNum > tNum) {
      year -= 1;
      occNum = dayNum(year, p.birthMonth, celebratedDay(p, year));
    }
    if (p.birthYear && year < p.birthYear) return null;
    const days = tNum - occNum;
    if (days <= 0) return null;
    if (p.birthYear && year === p.birthYear) {
      return `${plural(days, 'day')} since birth`;
    }
    return `${plural(days, 'day')} since last birthday`;
  }

  function bornWeekdayLabel(p) {
    if (!p.birthYear) return null;
    const d = new Date(p.birthYear, p.birthMonth - 1, p.birthDay);
    if (d.getFullYear() !== p.birthYear || d.getMonth() !== p.birthMonth - 1 || d.getDate() !== p.birthDay) {
      return null;
    }
    return `born on a ${WEEKDAYS_LONG[d.getDay()]}`;
  }

  /* ---------- Live countdown (days · hours · minutes · seconds) ---------- */
  function splitMs(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return {
      d: Math.floor(total / 86400),
      h: Math.floor((total % 86400) / 3600),
      m: Math.floor((total % 3600) / 60),
      s: total % 60,
    };
  }
  const formatCompact = ({ d, h, m, s }) => `${d ? `${d}d ` : ''}${pad2(h)}h ${pad2(m)}m ${pad2(s)}s`;
  const formatCalm = ({ d, h, m }) => (d ? `${d}d ${pad2(h)}h` : `${pad2(h)}h ${pad2(m)}m`);
  // Counts down to the birthday's midnight (their IANA midnight or local midnight); on the day itself, to the end of that day.
  const countdownTarget = (n) => n.targetMs;

  function compactTimer(target, label) {
    return `<span class="timer" role="timer" aria-live="off" aria-label="${esc(label)}" data-countdown="${target}" data-format="compact">${formatCompact(splitMs(target - Date.now()))}</span>`;
  }

  function calmTimer(target, label) {
    return `<span class="timer" aria-label="${esc(label)}" data-countdown="${target}" data-format="calm">${formatCalm(splitMs(target - Date.now()))}</span>`;
  }

  function blockTimer(target, label) {
    const p = splitMs(target - Date.now());
    const cell = (unit, text) => `<div class="cd-cell"><span class="cd-num" data-unit="${unit}">${unit === 'd' ? p.d : pad2(p[unit])}</span><span class="micro">${text}</span></div>`;
    return `<div class="countdown" role="timer" aria-live="off" aria-label="${esc(label)}" data-countdown="${target}">${cell('d', 'days')}${cell('h', 'hrs')}${cell('m', 'min')}${cell('s', 'sec')}</div>`;
  }

  /* ---------- Timezones (IANA via Intl, with explicit UTC±H[:MM] fallback) ---------- */
  function timeIn(tz) {
    const raw = String(tz || '').trim();
    if (!raw) return null;
    const fmt = { hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false };

    if (isValidIana(raw)) {
      try { return new Intl.DateTimeFormat('en-GB', { ...fmt, timeZone: raw }).format(new Date()).toLowerCase(); }
      catch { /* fall through */ }
    }

    const s = raw.toUpperCase().replace('−', '-');
    const m = s.match(/^(?:UTC|GMT)?\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/);
    if (!m) return null;
    const offset = (m[1] === '-' ? -1 : 1) * (Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0));
    if (Math.abs(offset) > 14) return null;

    const now = new Date();
    const shifted = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + offset * 3600000);
    return `${WEEKDAYS[shifted.getDay()]} ${pad2(shifted.getHours())}:${pad2(shifted.getMinutes())}`;
  }

  /* ---------- Data model ---------- */
  function parseLikes(input) {
    const raw = Array.isArray(input) ? input : String(input ?? '').split(',');
    const seen = new Set();
    return raw
      .map((s) => String(s).trim().slice(0, 40))
      .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
      .slice(0, 24);
  }

  function parseGiftIdeas(input) {
    if (input === null || input === undefined) return [];
    const raw = Array.isArray(input)
      ? input.map((item) => (typeof item === 'string' ? item : (item && typeof item.text === 'string' ? item.text : '')))
      : String(input).split(/[\r\n,]+/);
    const seen = new Set();
    return raw
      .map((s) => String(s).trim().slice(0, 80))
      .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
      .slice(0, 20);
  }

  function parseWishedYear(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const y = typeof raw === 'number' ? raw : parseInt(String(raw).trim(), 10);
    return Number.isInteger(y) && y >= 1900 && y <= 2999 ? y : null;
  }

  function normalizeSocialUrl(raw) {
    const s = String(raw ?? '').trim().slice(0, 300);
    if (!s) return '';
    if (/\s/.test(s) || s.startsWith('/')) return null;
    let candidate;
    if (/^https?:\/\//i.test(s)) {
      candidate = s;
    } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) {
      return null;
    } else {
      candidate = `https://${s}`;
    }
    try {
      const url = new URL(candidate);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
      const host = url.hostname;
      if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function parseSocials(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const out = {};
    for (const { key } of SOCIAL_PLATFORMS) {
      const normalized = normalizeSocialUrl(raw[key]);
      if (normalized) out[key] = normalized;
    }
    return out;
  }

  const personGiftIdeas = (p) => (p && Array.isArray(p.giftIdeas) ? p.giftIdeas : []);
  const personWishedYear = (p) => (p && Number.isInteger(p.wishedYear) ? p.wishedYear : null);
  const personSocials = (p) => {
    const raw = p && p.socials && typeof p.socials === 'object' ? p.socials : null;
    if (!raw) return [];
    const items = [];
    for (const platform of SOCIAL_PLATFORMS) {
      const url = normalizeSocialUrl(raw[platform.key]);
      if (url) items.push({ platform, url });
    }
    return items;
  };
  const currentYearFor = (p, now = new Date()) => todayYmd(now, activeTimeZone(p)).year;
  const isWishedThisYear = (p, now = new Date()) => personWishedYear(p) === currentYearFor(p, now);
  const clonePerson = (p) => (typeof structuredClone === 'function' ? structuredClone(p) : JSON.parse(JSON.stringify(p)));

  function normalizePerson(r, { strict = true } = {}) {
    if (!r || typeof r !== 'object') return null;
    const name = String(r.name ?? '').trim().slice(0, 80);
    const circle = CIRCLES[r.circle] ? r.circle : null;
    const birthMonth = parseInt(r.birthMonth, 10);
    const birthDay = parseInt(r.birthDay, 10);
    const today = startOfToday();
    const thisYear = today.getFullYear();
    const rawYear = typeof r.birthYear === 'string' ? r.birthYear.trim() : r.birthYear;
    const hasYear = !(rawYear === null || rawYear === undefined || rawYear === '');
    let birthYear = hasYear ? Number(rawYear) : null;

    if (!name || !circle) return null;
    if (!(birthMonth >= 1 && birthMonth <= 12)) return null;
    if (strict) {
      if (hasYear && (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > thisYear)) return null;
      if (!(birthDay >= 1 && birthDay <= daysInMonth(birthMonth, birthYear))) return null;
      if (birthYear !== null && new Date(birthYear, birthMonth - 1, birthDay) > today) return null;
    } else {
      if (hasYear && !Number.isInteger(birthYear)) {
        const parsed = parseInt(rawYear, 10);
        birthYear = Number.isFinite(parsed) ? parsed : null;
      }
      if (!(birthDay >= 1 && birthDay <= daysInMonth(birthMonth, null))) return null;
    }

    const likes = parseLikes(r.likes);
    const giftIdeas = parseGiftIdeas(r.giftIdeas);
    const wishedYear = parseWishedYear(r.wishedYear);
    const socials = parseSocials(r.socials);
    const om = (r.onlineMeta && typeof r.onlineMeta === 'object') ? r.onlineMeta : {};
    const country = String(om.country ?? '').trim().toUpperCase();
    const normalizedMeta = {
      ...om,
      username: String(om.username ?? '').trim().replace(/^@/, '').slice(0, 60),
      platform: String(om.platform ?? '').trim().slice(0, 40),
      timezone: String(om.timezone ?? '').trim().slice(0, 40),
      country: COUNTRY_SET.has(country) ? country : '',
    };

    const out = {
      ...r,
      id: typeof r.id === 'string' && r.id ? r.id : uid(),
      name,
      circle,
      birthMonth,
      birthDay,
      birthYear,
      description: String(r.description ?? '').trim().slice(0, 600),
      likes,
      favoriteFood: String(r.favoriteFood ?? '').trim().slice(0, 80),
      onlineMeta: normalizedMeta,
    };
    if (giftIdeas.length) out.giftIdeas = giftIdeas;
    else delete out.giftIdeas;
    if (wishedYear !== null) out.wishedYear = wishedYear;
    else delete out.wishedYear;
    if (Object.keys(socials).length) out.socials = socials;
    else delete out.socials;
    return out;
  }

  function loadPeople() {
    corruptedRaw = null;
    let raw = null;
    try {
      raw = localStorage.getItem(KEYS.people);
    } catch {
      storageAvailable = false;
      return [];
    }
    if (raw === null) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        corruptedRaw = raw;
        return [];
      }
      return parsed.map((r) => normalizePerson(r, { strict: false })).filter(Boolean);
    } catch {
      corruptedRaw = raw;
      return [];
    }
  }

  function savePeople() {
    if (corruptedRaw !== null) {
      updateStorageStatus();
      toast('resolve corrupted storage before saving');
      return false;
    }
    const ok = store.set(KEYS.people, JSON.stringify(state.people));
    storageAvailable = ok;
    if (ok) store.set(KEYS.lastModifiedAt, new Date().toISOString());
    updateStorageStatus();
    if (!ok) toast('could not save — storage unavailable');
    return ok;
  }

  const byId = (id) => state.people.find((p) => p.id === id);

  function upsert(person) {
    const i = state.people.findIndex((p) => p.id === person.id);
    if (i === -1) state.people.push(person);
    else state.people[i] = person;
    savePeople();
  }

  function removePerson(id) {
    state.people = state.people.filter((p) => p.id !== id);
    savePeople();
  }

  /* ---------- State ---------- */
  const parseHash = () => {
    const h = location.hash.replace(/^#\/?/, '');
    return CIRCLE_IDS.includes(h) ? h : 'all';
  };

  const state = {
    people: loadPeople(),
    circle: parseHash(),
    view: store.get(KEYS.view) === 'calendar' ? 'calendar' : 'upcoming',
    sort: store.get(KEYS.sort) === 'name' ? 'name' : 'date',
    tzMode: store.get(KEYS.tzMode) === 'local' ? 'local' : 'their',
    query: '',
    country: '',
  };

  const scoped = () => (state.circle === 'all'
    ? state.people
    : state.people.filter((p) => p.circle === state.circle));

  function matchesQuery(p, q) {
    if (!q) return true;
    const onlineBits = p.circle === 'online'
      ? [p.onlineMeta.username, `@${p.onlineMeta.username}`, p.onlineMeta.platform, p.onlineMeta.timezone,
        personTimeZone(p), p.onlineMeta.country, countryName(p.onlineMeta.country)]
      : [];
    const hay = [
      p.name, p.description, p.favoriteFood, ...p.likes, ...personGiftIdeas(p),
      ...personSocials(p).flatMap((s) => [s.platform.label, s.url]), ...onlineBits,
      CIRCLES[p.circle].label, MONTHS[p.birthMonth - 1], MON[p.birthMonth - 1],
      zodiacSign(p.birthMonth, p.birthDay),
    ].join(' ').toLowerCase();
    return q.split(/\s+/).every((t) => hay.includes(t));
  }

  const initials = (name) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length > 1) {
      const first = Array.from(parts[0])[0] || '';
      const last = Array.from(parts[parts.length - 1])[0] || '';
      return (first + last).toLowerCase();
    }
    return Array.from(name.trim()).slice(0, 2).join('').toLowerCase();
  };

  /* ---------- Render: shared bits ---------- */
  let revealIndex = 0;
  let animateNext = true;
  const reveal = () => {
    if (!animateNext) return '';
    const delay = Math.min(50 + revealIndex++ * 70, 330);
    return ` data-reveal style="--d:${delay}ms"`;
  };

  const circleTag = (p) => `<span class="tag">${esc(CIRCLES[p.circle].title)}</span>`;

  function onlineInline(p) {
    if (p.circle !== 'online') return '';
    const om = p.onlineMeta;
    const tz = personTimeZone(p) || om.timezone;
    return [
      om.username ? `@${om.username}` : null,
      om.country ? countryName(om.country) : null,
      om.platform || null,
      tz || null,
    ].filter(Boolean).join(' · ');
  }

  function renderPills(likes, limit = 6) {
    if (!likes.length) return '';
    const shown = likes.slice(0, limit);
    const more = likes.length - shown.length;
    return `<div class="tags">${shown.map((l) => `<span class="tag">${esc(l)}</span>`).join('')}${more > 0 ? `<span class="tag">+${more}</span>` : ''}</div>`;
  }

  /* ---------- Render: page ---------- */
  function renderPage({ animate = true } = {}) {
    animateNext = animate && !reduceMotion.matches;
    revealIndex = 0;

    const app = $('#app');
    const now = new Date();
    const today = startOfToday();
    const list = scoped()
      .map((p) => ({ p, n: nextBirthday(p, now) }))
      .sort(compareUpcoming);

    const title = state.circle === 'all' ? 'birthdays' : CIRCLES[state.circle].title;
    const dateLabel = `${WEEKDAYS[today.getDay()]} · ${today.getDate()} ${MON[today.getMonth()]} ${today.getFullYear()}`;

    let lede;
    if (!state.people.length) {
      lede = 'a quiet place for the dates that matter — family, friends, and the people you only know by username.';
    } else {
      const scope = state.circle === 'all'
        ? `${plural(list.length, 'person', 'people')} across three circles.`
        : `${plural(list.length, 'person', 'people')} in ${CIRCLES[state.circle].label}.`;
      const next = list.find((e) => e.n.days > 0) || list[0];
      if (next) {
        const nextFlag = flagHtml(personCountry(next.p), 'name-flag');
        lede = `${esc(scope)} next up: <strong>${esc(next.p.name)}</strong>${nextFlag} — ${esc(countdownLong(next.n.days))}.`;
      } else {
        lede = `${esc(scope)} nobody here yet.`;
      }
    }

    let html = `
      <header class="page-head"${reveal()}>
        <div class="halftone halftone-corner" aria-hidden="true"></div>
        <div class="page-head-top">
          <p class="micro">${esc(dateLabel)}</p>
          ${state.people.length && corruptedRaw === null ? `<button class="link-btn" type="button" data-action="add">+ add person <span class="arr" aria-hidden="true">↗</span></button>` : ''}
        </div>
        <h1 class="page-title">${esc(title)}</h1>
        <p class="lede">${lede}</p>
      </header>`;

    if (corruptedRaw !== null) {
      html += `
        <section class="empty notice"${reveal()} role="alert" aria-labelledby="corruptedTitle">
          <div class="halftone halftone--dense halftone-floor" aria-hidden="true"></div>
          <p class="section-label">!! — storage error</p>
          <h2 id="corruptedTitle">saved data could not be read.</h2>
          <p class="lede">the browser value at <code>${esc(KEYS.people)}</code> is not valid json. your raw data has been left untouched so nothing is overwritten silently.</p>
          <div class="actions">
            <button class="btn btn-primary" type="button" data-action="download-corrupted">download raw backup</button>
            <button class="link-btn" type="button" data-action="copy-corrupted">copy raw</button>
            <button class="link-btn" type="button" data-action="reset-corrupted">reset storage</button>
          </div>
          <div class="inline-confirm inline-confirm--page" id="corruptedResetConfirm" hidden>
            <span class="micro">permanently clear ${esc(KEYS.people)} and start fresh?</span>
            <div class="inline-confirm-actions">
              <button class="link-btn" type="button" data-action="reset-corrupted-cancel">cancel</button>
              <button class="btn btn-primary btn-sm" type="button" data-action="reset-corrupted-confirm">confirm reset</button>
            </div>
          </div>
        </section>`;
      app.innerHTML = html;
      afterRender(title);
      return;
    }

    if (!state.people.length) {
      html += `
        <section class="empty"${reveal()} aria-labelledby="emptyTitle">
          <div class="halftone halftone--dense halftone-floor" aria-hidden="true"></div>
          <p class="section-label">00 — empty</p>
          <h2 id="emptyTitle">no birthdays yet.</h2>
          <p class="lede">add someone from your family, friends, or online circles. everything stays in this browser — nothing is uploaded.</p>
          <div class="actions">
            <button class="btn btn-primary" type="button" data-action="add">add person</button>
            <button class="link-btn" type="button" data-action="sample">load sample data <span class="arr" aria-hidden="true">↗</span></button>
            <button class="link-btn" type="button" data-action="import">import json <span class="arr" aria-hidden="true">↗</span></button>
          </div>
        </section>`;
      app.innerHTML = html;
      afterRender(title);
      return;
    }

    // Stats — hairline-divided cells
    const thisMonth = list.filter((e) => e.p.birthMonth === today.getMonth() + 1).length;
    const next30 = list.filter((e) => e.n.days <= 30).length;
    const todayCount = list.filter((e) => e.n.days === 0).length;
    html += `
      <section class="stats"${reveal()} aria-label="summary">
        <div class="stat"><span class="stat-value">${list.length}</span><span class="micro">tracked</span></div>
        <div class="stat"><span class="stat-value">${todayCount}</span><span class="micro">today</span></div>
        <div class="stat"><span class="stat-value">${next30}</span><span class="micro">next 30 days</span></div>
        <div class="stat"><span class="stat-value">${thisMonth}</span><span class="micro">in ${MON[today.getMonth()]}</span></div>
      </section>`;

    let sectionNo = 0;
    const label = (text) => `${pad2(++sectionNo)} — ${text}`;

    // One "loud" inverted chip allowed per view: used on Today's birthday, or on the #1 Next Up card if none today.
    const todays = list.filter((e) => e.n.days === 0);
    if (todays.length) {
      html += `
        <section class="section"${reveal()} aria-labelledby="todayLabel">
          <div class="section-head">
            <h2 class="section-label" id="todayLabel">${label('today')}</h2>
            <span class="micro">${esc(MONTHS[today.getMonth()])} ${today.getDate()}</span>
          </div>
          <div class="feature-list">
            ${todays.map(({ p, n }, idx) => {
              const online = onlineInline(p);
              const meta = [CIRCLES[p.circle].label, turningLabel(n), online].filter(Boolean).join(' · ');
              const wished = isWishedThisYear(p, now);
              return `
              <article class="feature">
                <div class="feature-body">
                  <div class="tags">
                    <span class="tag${idx === 0 ? ' tag--invert' : ''}">happy birthday</span>
                    ${wished ? '<span class="tag">✓ wished</span>' : ''}
                  </div>
                  <h3 class="feature-name">
                    <button class="stretch-btn" type="button" data-open="${esc(p.id)}">${esc(p.name)}${flagHtml(personCountry(p), 'name-flag')}</button>
                  </h3>
                  <p class="micro">${esc(meta)}</p>
                  ${p.description ? `<p class="serif">${esc(p.description)}</p>` : ''}
                  ${renderPills(p.likes, 5)}
                  <div class="feature-timer">
                    <span class="pulse" aria-hidden="true"></span>
                    <span>left today ·</span>
                    ${compactTimer(countdownTarget(n), `time remaining in ${p.name}'s birthday`)}
                  </div>
                </div>
                <div class="feature-date" aria-hidden="true">
                  <span class="feature-day">${pad2(n.day)}</span>
                  <span class="micro">${MON[n.month - 1]}</span>
                </div>
              </article>`;
            }).join('')}
          </div>
        </section>`;
    }

    if (state.view === 'upcoming') {
      const upNext = list.filter((e) => e.n.days > 0).slice(0, 3);
      if (upNext.length) {
        const loudAvailable = todays.length === 0;
        html += `
          <section class="section"${reveal()} aria-labelledby="nextLabel">
            <div class="section-head">
              <h2 class="section-label" id="nextLabel">${label('next up')}</h2>
              <span class="micro">soonest ${upNext.length}</span>
            </div>
            <div class="card-grid">
              ${upNext.map(({ p, n }, idx) => {
                const turn = turningLabel(n);
                const loud = loudAvailable && idx === 0;
                const cc = personCountry(p);
                const wished = isWishedThisYear(p, now);
                const footTag = state.circle === 'all'
                  ? circleTag(p)
                  : (cc
                    ? `<span class="tag">${flagHtml(cc)} ${esc(countryName(cc))}</span>`
                    : (p.circle === 'online' && p.onlineMeta.platform
                      ? `<span class="tag">${esc(p.onlineMeta.platform)}</span>`
                      : (p.likes[0] ? `<span class="tag">${esc(p.likes[0])}</span>` : '')));
                const footTags = [footTag, wished ? '<span class="tag">✓ wished</span>' : ''].filter(Boolean).join('');
                return `
                <article class="card">
                  <div class="card-top">
                    <span class="monogram" aria-hidden="true">${esc(initials(p.name))}</span>
                    <span class="tag${loud ? ' tag--invert' : ''}">${countdownShort(n.days)}</span>
                  </div>
                  <h3 class="card-title">
                    <button class="stretch-btn" type="button" data-open="${esc(p.id)}">${esc(p.name)}${flagHtml(cc, 'name-flag')}</button>
                  </h3>
                  <p class="micro card-meta">${shortDate(p)}${turn ? ` · ${esc(turn)}` : ''}</p>
                  <div class="card-timer${idx === 0 ? '' : ' card-timer--calm'}">
                    ${idx === 0
                      ? `<span class="pulse" aria-hidden="true"></span>${compactTimer(countdownTarget(n), `countdown to ${p.name}'s birthday`)}`
                      : calmTimer(countdownTarget(n), `countdown to ${p.name}'s birthday`)}
                  </div>
                  ${footTags ? `<div class="card-foot tags">${footTags}</div>` : ''}
                </article>`;
              }).join('')}
            </div>
          </section>`;
      }
    }

    // Main results (search-driven; re-rendered without the page entrance)
    const isCal = state.view === 'calendar';
    html += `
      <section class="section"${reveal()} aria-labelledby="resultsLabel">
        <div class="section-head">
          <h2 class="section-label" id="resultsLabel">${label(isCal ? 'calendar' : 'everyone')}</h2>
          <div class="section-head-meta">
            <button class="link-btn filter-clear-btn" id="clearFiltersBtn" type="button" data-action="clear-filters" hidden>clear</button>
            <span class="micro" id="resultCount" aria-live="polite"></span>
          </div>
        </div>
        <div class="toolbar">
          <label class="search">
            <span class="visually-hidden">search people</span>
            <span class="micro" aria-hidden="true">find</span>
            <input id="search" type="search" autocomplete="off" spellcheck="false"
              placeholder="name, likes, country, platform…" value="${esc(state.query)}">
            <kbd aria-hidden="true">/</kbd>
          </label>
          ${isCal ? '' : `
          <div class="seg" role="radiogroup" aria-label="sort">
            <button type="button" role="radio" data-sort="date" aria-checked="${state.sort === 'date'}" tabindex="${state.sort === 'date' ? 0 : -1}">by date</button>
            <button type="button" role="radio" data-sort="name" aria-checked="${state.sort === 'name'}" tabindex="${state.sort === 'name' ? 0 : -1}">by name</button>
          </div>`}
        </div>
        <div id="countryStrip"></div>
        <div id="results"></div>
      </section>`;

    app.innerHTML = html;
    renderResults();
    afterRender(title);
  }

  function afterRender(title) {
    renderNav();
    document.title = title === 'birthdays' ? 'birthdays' : `${title} — birthdays`;
  }

  /* ---------- Render: results ---------- */
  function renderCountryStrip(scopePeople) {
    const strip = $('#countryStrip');
    if (!strip) return;
    const tally = new Map();
    for (const p of scopePeople) {
      const cc = personCountry(p);
      if (cc) tally.set(cc, (tally.get(cc) || 0) + 1);
    }
    if (state.country && !tally.has(state.country)) state.country = '';
    if (!tally.size) { strip.innerHTML = ''; return; }

    const entries = [...tally.entries()]
      .map(([code, count]) => ({ code, count, name: countryName(code) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    strip.innerHTML = `<div class="country-strip" role="group" aria-label="filter online friends by country">
      <span class="micro strip-label">from</span>
      ${entries.map(({ code, count, name }) => {
        const active = state.country === code;
        return `<button type="button" class="tag country-chip" data-country="${code}" aria-pressed="${active}">
          ${flagHtml(code)} ${esc(name)} · ${count}
        </button>`;
      }).join('')}
    </div>`;
  }

  function renderResults() {
    const box = $('#results');
    if (!box) return;
    const scopePeople = scoped();
    renderCountryStrip(scopePeople);

    const q = state.query.trim().toLowerCase();
    const now = new Date();
    const today = startOfToday();
    const list = scopePeople
      .filter((p) => (!state.country || personCountry(p) === state.country) && matchesQuery(p, q))
      .map((p) => ({ p, n: nextBirthday(p, now) }));

    const count = $('#resultCount');
    if (count) count.textContent = plural(list.length, 'person', 'people');
    const clearBtn = $('#clearFiltersBtn');
    if (clearBtn) {
      const hasFilter = Boolean(q || state.country);
      clearBtn.hidden = !hasFilter;
      if (hasFilter) {
        clearBtn.textContent = (q && state.country) ? 'clear filters' : (q ? 'clear search' : 'clear filter');
      }
    }

    if (state.view === 'calendar') {
      box.innerHTML = renderCalendar(list, today, q);
      return;
    }

    if (!list.length) {
      box.innerHTML = noResults(q);
      return;
    }

    if (state.sort === 'name') list.sort((a, b) => a.p.name.localeCompare(b.p.name));
    else list.sort(compareUpcoming);

    const showCircle = state.circle === 'all';
    box.innerHTML = `<ul class="list">${list.map(({ p, n }) => {
      const turn = turningLabel(n);
      const online = onlineInline(p);
      const wished = isWishedThisYear(p, now);
      const metaBits = [
        showCircle ? CIRCLES[p.circle].title : null,
        turn,
        wished ? '✓ wished' : null,
        online || null,
      ].filter(Boolean);
      const hasFoot = p.likes.length > 0 || Boolean(p.favoriteFood);
      const countHtml = `· ${countdownLong(n.days)}`;

      return `
      <li>
        <article class="entry">
          <div class="entry-head">
            <div class="entry-title-wrap">
              <h3 class="entry-name">
                <button class="stretch-btn" type="button" data-open="${esc(p.id)}">${esc(p.name)}${flagHtml(personCountry(p), 'name-flag')}</button>
              </h3>
              ${metaBits.length ? `<span class="micro">${esc(metaBits.join(' · '))}</span>` : ''}
            </div>
            <div class="entry-right">
              <span class="entry-date">${shortDate(p)}</span>
              <span class="entry-count${n.days <= 7 ? ' is-soon' : ''}">${countHtml}</span>
            </div>
          </div>
          ${p.description ? `<p class="serif">${esc(p.description)}</p>` : ''}
          ${hasFoot ? `
          <div class="entry-foot">
            ${renderPills(p.likes, 6)}
            ${p.favoriteFood ? `<span class="micro">food · <span class="micro-strong">${esc(p.favoriteFood)}</span></span>` : ''}
          </div>` : ''}
        </article>
      </li>`;
    }).join('')}</ul>`;
  }

  function renderCalendar(list, today, q) {
    if (!list.length && (q || state.country)) return noResults(q);
    const currentMonth = today.getMonth() + 1;
    const showCircle = state.circle === 'all';
    return `<div class="month-grid">${MONTHS.map((name, i) => {
      const m = i + 1;
      const people = list
        .filter((e) => e.p.birthMonth === m)
        .sort((a, b) => a.p.birthDay - b.p.birthDay || a.p.name.localeCompare(b.p.name));
      const isCurrent = m === currentMonth;
      return `
        <article class="month${isCurrent ? ' is-current' : ''}${people.length ? '' : ' is-empty'}" aria-label="${name}">
          <header class="month-head">
            <h3 class="section-label">${pad2(m)} — ${MON[i]}</h3>
            <div class="month-head-right">
              ${isCurrent
                ? `<span class="micro month-now"><span class="pulse" aria-hidden="true"></span>now</span>`
                : (people.length ? `<span class="micro">${people.length}</span>` : '')}
              <button class="month-add" type="button" data-action="add-month" data-month="${m}" aria-label="add birthday in ${name}" title="add birthday in ${name}">+</button>
            </div>
          </header>
          ${people.length ? `<ul class="month-list">${people.map(({ p, n }) => {
            const isToday = n.days === 0;
            return `
            <li>
              <button class="month-item${isToday ? ' is-today' : ''}" type="button" data-open="${esc(p.id)}">
                <span class="d">${pad2(p.birthDay)}</span>
                <span class="n">${esc(p.name)}${flagHtml(personCountry(p), 'name-flag')}</span>
                ${isToday
                  ? '<span class="month-today"><span class="pulse" aria-hidden="true"></span>today</span>'
                  : (showCircle ? `<span class="c">${CIRCLES[p.circle].short}</span>` : '<span></span>')}
              </button>
            </li>`;
          }).join('')}</ul>` : '<p class="micro">— none</p>'}
        </article>`;
    }).join('')}</div>`;
  }

  function noResults(q) {
    if (q && state.country) {
      return `<div class="no-results">
        <p>no matches for “${esc(q)}” in ${flagHtml(state.country)} ${esc(countryName(state.country))}.</p>
        <button class="link-btn" type="button" data-action="clear-filters">clear filters</button>
      </div>`;
    }
    if (q) {
      return `<div class="no-results">
        <p>no matches for “${esc(q)}”. try a name, country, like, or platform.</p>
        <button class="link-btn" type="button" data-action="clear-filters">clear search</button>
      </div>`;
    }
    if (state.country) {
      return `<div class="no-results">
        <p>no matches in ${flagHtml(state.country)} ${esc(countryName(state.country))}.</p>
        <button class="link-btn" type="button" data-action="clear-filters">clear filter</button>
      </div>`;
    }
    const where = state.circle === 'all' ? 'here' : `in ${CIRCLES[state.circle].label}`;
    return `<p class="no-results">nobody ${esc(where)} yet. <button class="link-btn" type="button" data-action="add">add someone <span class="arr" aria-hidden="true">↗</span></button></p>`;
  }

  /* ---------- Render: navigation ---------- */
  function renderNav() {
    const counts = { all: state.people.length };
    CIRCLE_IDS.forEach((c) => { counts[c] = state.people.filter((p) => p.circle === c).length; });
    const items = [['all', 'all circles'], ...CIRCLE_IDS.map((c) => [c, CIRCLES[c].label])];
    $('#circleNav').innerHTML = items.map(([id, text]) => {
      const active = state.circle === id;
      return `<li><a class="nav-item${active ? ' is-active' : ''}" href="#${id}"${active ? ' aria-current="page"' : ''}>
        <span class="arrow" aria-hidden="true">→</span>${esc(text)}<span class="count">${counts[id]}</span></a></li>`;
    }).join('');

    const topCircle = $('#topbarCircle');
    if (topCircle) {
      topCircle.textContent = state.circle === 'all' ? 'all' : CIRCLES[state.circle].title;
    }

    const topView = $('#topbarView');
    if (topView) {
      const nextView = state.view === 'calendar' ? 'upcoming' : 'calendar';
      topView.textContent = nextView === 'calendar' ? 'cal' : 'list';
      topView.setAttribute('aria-label', `switch to ${nextView} view`);
      topView.setAttribute('title', `switch to ${nextView} view`);
    }

    const clearItem = $('#clearAllItem');
    if (clearItem) clearItem.hidden = state.people.length === 0;
    const clearConfirm = $('#clearAllConfirm');
    if (clearConfirm) clearConfirm.hidden = true;

    $$('[data-view]').forEach((b) => {
      const active = b.dataset.view === state.view;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  /* ---------- Modal ---------- */
  let modalEl = null;
  let closingModalEl = null;
  let modalCloseTimer = null;
  let lastFocus = null;
  let activeDetailId = null;
  let activeCountryClose = null;
  let pendingImport = null;
  let formDirty = false;
  let discardArmed = false;
  let overlayDown = false;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';
  const isVisibleFocusable = (el) => Boolean(el) && !el.hidden && !el.closest('[hidden]') && el.offsetParent !== null;

  function openModal(inner, { formMode = false, focus = null } = {}) {
    if (modalCloseTimer) {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    if (closingModalEl) {
      closingModalEl.remove();
      closingModalEl = null;
    }
    const root = $('#modalRoot');
    if (!modalEl) {
      lastFocus = document.activeElement;
      root.innerHTML = `<div class="overlay" data-overlay>
        <div class="panel" role="dialog" aria-modal="true" aria-labelledby="modalTitle"></div></div>`;
      modalEl = root.firstElementChild;
      document.body.classList.add('modal-open');
    }
    const panel = $('.panel', modalEl);
    panel.classList.toggle('panel--form', formMode);
    panel.innerHTML = inner;
    // replay the settle animation when swapping content
    panel.style.animation = 'none';
    void panel.offsetHeight;
    panel.style.animation = '';
    const target = (focus && $(focus, panel)) || $('[autofocus]', panel) || $$(FOCUSABLE, panel)[0];
    if (target) target.focus({ preventScroll: true });
    return panel;
  }

  function closeModal() {
    activeDetailId = null;
    activeCountryClose = null;
    pendingImport = null;
    formDirty = false;
    discardArmed = false;
    if (!modalEl) return;
    const el = modalEl;
    modalEl = null;
    closingModalEl = el;
    const done = () => {
      modalCloseTimer = null;
      if (closingModalEl === el) closingModalEl = null;
      el.remove();
      if (!modalEl) {
        document.body.classList.remove('modal-open');
        if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
      }
    };
    if (reduceMotion.matches) { done(); return; }
    el.classList.add('closing');
    modalCloseTimer = setTimeout(done, 150);
  }

  function requestCloseModal(onDiscard = closeModal) {
    if (modalEl && $('#personForm', modalEl) && formDirty && !discardArmed) {
      discardArmed = true;
      const err = $('#formError', modalEl);
      if (err) err.textContent = 'unsaved changes — press esc or cancel again to discard.';
      return false;
    }
    formDirty = false;
    discardArmed = false;
    onDiscard();
    return true;
  }

  function trapTab(e) {
    if (e.key !== 'Tab') return;
    let items = null;
    if (modalEl) {
      items = $$(FOCUSABLE, $('.panel', modalEl)).filter(isVisibleFocusable);
    } else if (document.body.classList.contains('menu-open')) {
      items = [
        ...$$(FOCUSABLE, $('.topbar')),
        ...$$(FOCUSABLE, $('#sidebar')),
      ].filter(isVisibleFocusable);
    }
    if (!items || !items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (!items.includes(document.activeElement)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
      return;
    }
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Detail view ---------- */
  function openDetail(id, { focus = '[data-action="edit"]' } = {}) {
    const p = byId(id);
    if (!p) return;
    activeDetailId = p.id;
    const now = new Date();
    const resolvedTz = personTimeZone(p);
    const n = nextBirthday(p, now);
    const curYear = currentYearFor(p, now);
    const wished = isWishedThisYear(p, now);
    const gifts = personGiftIdeas(p);
    const socials = personSocials(p);
    const zodiac = zodiacSign(p.birthMonth, p.birthDay);
    const milestone = milestoneCallout(p, n);
    const meta = [
      `${MON[p.birthMonth - 1]} ${p.birthDay}${p.birthYear ? `, ${p.birthYear}` : ''}`,
      milestone ? null : turningLabel(n),
      countdownLong(n.days),
    ].filter(Boolean).join(' · ');

    const subMeta = [
      bornWeekdayLabel(p),
      daysSinceLastBirthday(p, now),
    ].filter(Boolean).join(' · ');

    const facts = [];
    if (p.likes.length) {
      facts.push(['likes', `<div class="tags">${p.likes.map((l) => `<span class="tag">${esc(l)}</span>`).join('')}</div>`]);
    }
    if (p.favoriteFood) facts.push(['favorite food', esc(p.favoriteFood)]);
    if (gifts.length) {
      facts.push(['gift ideas', `<ul class="gift-list">${gifts.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>`]);
    }
    if (p.birthYear) {
      const age = Math.max(0, n.days === 0 ? n.turning : n.turning - 1);
      facts.push(['age', `${age} <span class="micro sub">born ${p.birthYear}</span>`]);
    }
    if (p.birthMonth === 2 && p.birthDay === 29) {
      facts.push(['leap day', 'celebrated feb 28 in common years']);
    }
    if (p.circle === 'online') {
      const om = p.onlineMeta;
      if (om.country) {
        facts.push(['from', `${flagHtml(om.country)} ${esc(countryName(om.country))} <span class="micro">· ${esc(om.country)}</span>`]);
      }
      if (om.username) {
        const handle = `@${om.username}`;
        facts.push(['username', `<button class="copy-btn" type="button" data-copy="${esc(handle)}" title="copy username">${esc(handle)}<span class="micro copy-hint">copy</span></button>`, true]);
      }
      if (om.platform) facts.push(['platform', esc(om.platform)]);
      const tzDisplay = resolvedTz || om.timezone;
      if (tzDisplay) {
        const t = timeIn(tzDisplay);
        facts.push(['timezone', `${esc(tzDisplay)}${t ? `<span class="micro sub">their time · <span data-live-clock="${esc(tzDisplay)}">${esc(t)}</span></span>` : ''}`, true]);
      }
    }

    const tzSuffix = resolvedTz ? (n.tz ? ` · ${n.tz}` : ' · your time') : '';
    const timerCaption = (n.days === 0
      ? 'left in birthday today'
      : `until ${MON[n.month - 1]} ${pad2(n.day)} · 00:00`) + tzSuffix;

    const timerFoot = resolvedTz
      ? `<div class="cd-foot">
          <div class="seg seg--sm" role="radiogroup" aria-label="countdown timezone">
            <button type="button" role="radio" data-tz-mode="their" aria-checked="${state.tzMode === 'their'}" tabindex="${state.tzMode === 'their' ? 0 : -1}">their time</button>
            <button type="button" role="radio" data-tz-mode="local" aria-checked="${state.tzMode === 'local'}" tabindex="${state.tzMode === 'local' ? 0 : -1}">my time</button>
          </div>
          <p class="micro cd-caption">${esc(timerCaption)}</p>
        </div>`
      : `<p class="micro cd-caption">${esc(timerCaption)}</p>`;

    openModal(`
      <div class="panel-head">
        <span class="micro">${esc(CIRCLES[p.circle].label)}</span>
        <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
      </div>
      <h2 class="panel-title" id="modalTitle">${esc(p.name)}${flagHtml(personCountry(p), 'name-flag')}</h2>
      <p class="micro panel-meta">${esc(meta)}</p>
      <div class="panel-status-row">
        ${(zodiac || milestone) ? `<div class="tags">
          ${zodiac ? `<span class="tag">${esc(zodiac)}</span>` : ''}
          ${milestone ? `<span class="tag tag--milestone">${esc(milestone)}</span>` : ''}
        </div>` : ''}
        <button class="tag tag-btn${wished ? ' is-active' : ''}" type="button" data-action="toggle-wished" data-id="${esc(p.id)}" aria-pressed="${wished}">${wished ? `✓ wished ${curYear}` : `mark wished · ${curYear}`}</button>
      </div>
      ${subMeta ? `<p class="panel-submeta">${esc(subMeta)}</p>` : ''}
      ${blockTimer(countdownTarget(n), `live countdown for ${p.name}`)}
      ${timerFoot}
      ${p.description ? `<p class="serif">${esc(p.description)}</p>` : ''}
      ${socials.length ? `<div class="social-links" aria-label="social links">${socials.map(({ platform, url }) => `
        <a class="social-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(platform.title)} link in a new tab">${esc(platform.label)} <span class="arr" aria-hidden="true">↗</span></a>`).join('')}</div>` : ''}
      ${facts.length ? `<dl class="facts">${facts.map(([k, v, mono]) => `
        <div class="fact"><dt class="micro">${esc(k)}</dt><dd${mono ? ' class="mono"' : ''}>${v}</dd></div>`).join('')}</dl>` : ''}
      <div class="panel-actions">
        <button class="link-btn" type="button" data-action="delete" data-id="${esc(p.id)}">delete</button>
        <div class="right">
          <button class="link-btn" type="button" data-action="export-ics-person" data-id="${esc(p.id)}">export .ics</button>
          <button class="btn btn-primary" type="button" data-action="edit" data-id="${esc(p.id)}">edit</button>
        </div>
      </div>`, { focus });
  }

  /* ---------- Delete confirm ---------- */
  function confirmDelete(id) {
    const p = byId(id);
    if (!p) return;
    activeDetailId = null;
    openModal(`
      <div class="panel-head">
        <span class="micro">confirm</span>
        <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
      </div>
      <h2 class="panel-title" id="modalTitle">remove ${esc(p.name)}?</h2>
      <p class="lede" style="margin-top:.75rem">their birthday and notes will be deleted from this browser. this can’t be undone unless you have an export.</p>
      <div class="panel-actions">
        <button class="link-btn" type="button" data-action="open" data-id="${esc(p.id)}">cancel</button>
        <div class="right">
          <button class="btn btn-primary" type="button" data-action="confirm-delete" data-id="${esc(p.id)}">delete</button>
        </div>
      </div>`, { focus: '[data-action="open"]' });
  }

  /* ---------- Shortcuts modal ---------- */
  function openShortcutsModal() {
    activeDetailId = null;
    const rows = [
      ['/', 'focus search'],
      ['n', 'add a new person'],
      ['e', 'edit open person'],
      ['?', 'toggle shortcuts'],
      ['esc', 'close modal, menu, or clear filter'],
      ['← → ↑ ↓', 'switch segmented controls / options'],
      ['tab', 'cycle focus inside dialog or menu'],
    ];
    openModal(`
      <div class="panel-head" data-shortcuts-modal>
        <span class="micro">keyboard</span>
        <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
      </div>
      <h2 class="panel-title" id="modalTitle">shortcuts</h2>
      <dl class="facts">
        ${rows.map(([k, desc]) => `
        <div class="fact"><dt><kbd class="shortcut-kbd">${esc(k)}</kbd></dt><dd>${esc(desc)}</dd></div>`).join('')}
      </dl>
      <div class="panel-actions">
        <span class="micro">local-first · v${VERSION}</span>
        <div class="right">
          <button class="btn btn-primary" type="button" data-action="close">done</button>
        </div>
      </div>`, { focus: '[data-action="close"]' });
  }

  /* ---------- Add / edit form ---------- */
  function openForm(id = null, defaults = {}) {
    activeDetailId = null;
    activeCountryClose = null;
    const existing = id ? byId(id) : null;
    const p = existing || {
      name: '', circle: state.circle !== 'all' ? state.circle : 'friends',
      birthMonth: defaults.birthMonth || '', birthDay: '', birthYear: null, description: '', likes: [],
      favoriteFood: '', onlineMeta: { username: '', platform: '', timezone: '', country: '' },
    };
    const initCountry = p.onlineMeta.country || '';
    const initSocials = parseSocials(p.socials);
    const formYear = existing ? currentYearFor(existing) : new Date().getFullYear();
    const wishedChecked = existing ? isWishedThisYear(existing) : false;

    const panel = openModal(`
      <div class="panel-head">
        <span class="micro">${existing ? 'edit person' : 'new person'}</span>
        <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
      </div>
      <h2 class="panel-title" id="modalTitle">${existing ? esc(existing.name) : 'add a birthday'}</h2>

      <form class="form" id="personForm" novalidate>
        <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}">

        <div class="field">
          <label class="micro field-label" for="f-name">name</label>
          <input class="input" id="f-name" name="name" maxlength="80" autocomplete="off" value="${esc(p.name)}" placeholder="who is it?" autofocus>
        </div>

        <fieldset class="field">
          <legend class="micro field-label">circle</legend>
          <div class="seg">
            ${CIRCLE_IDS.map((c) => `
              <label><input type="radio" name="circle" value="${c}"${p.circle === c ? ' checked' : ''}>${CIRCLES[c].title}</label>`).join('')}
          </div>
        </fieldset>

        <fieldset class="field">
          <legend class="micro field-label">birthday</legend>
          <div class="field-row">
            <div class="select">
              <label class="visually-hidden" for="f-month">month</label>
              <select class="input" id="f-month" name="birthMonth">
                <option value="">month</option>
                ${MONTHS.map((m, i) => `<option value="${i + 1}"${Number(p.birthMonth) === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="select">
              <label class="visually-hidden" for="f-day">day</label>
              <select class="input" id="f-day" name="birthDay">
                <option value="">day</option>
              </select>
            </div>
            <div>
              <label class="visually-hidden" for="f-year">year (optional)</label>
              <input class="input" id="f-year" name="birthYear" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="year?" value="${esc(p.birthYear ?? '')}">
            </div>
          </div>
          <span class="hint">year is optional — used only to show age.</span>
        </fieldset>

        <div class="form-divider"><span class="micro">optional details</span></div>

        <div class="field">
          <label class="micro field-label" for="f-desc">description <span class="opt">· optional</span></label>
          <textarea class="input" id="f-desc" name="description" maxlength="600" placeholder="short bio, vibe, how you met…">${esc(p.description)}</textarea>
        </div>

        <div class="field">
          <label class="micro field-label" for="f-likes">likes <span class="opt">· comma-separated</span></label>
          <input class="input" id="f-likes" name="likes" autocomplete="off" value="${esc(p.likes.join(', '))}" placeholder="coffee, cats, lofi">
          <div class="tags likes-preview" id="likesPreview" aria-hidden="true"></div>
        </div>

        <div class="field-row-2 field-row-food">
          <div class="field">
            <label class="micro field-label" for="f-food">favorite food <span class="opt">· optional</span></label>
            <input class="input" id="f-food" name="favoriteFood" maxlength="80" autocomplete="off" value="${esc(p.favoriteFood)}" placeholder="ramen">
          </div>
          <div class="field">
            <label class="check-row check-row--inline">
              <input type="checkbox" id="f-wished" name="wishedThisYear" value="1"${wishedChecked ? ' checked' : ''}>
              <span class="micro">wished in ${formYear}</span>
            </label>
          </div>
        </div>

        <div class="field">
          <label class="micro field-label" for="f-gifts">gift ideas <span class="opt">· optional · one per line or comma</span></label>
          <textarea class="input input--sm" id="f-gifts" name="giftIdeas" maxlength="600" placeholder="matcha whisk, film roll…">${esc(personGiftIdeas(p).join('\n'))}</textarea>
        </div>

        <fieldset class="field social-fields">
          <legend class="micro field-label">social links <span class="opt">· optional</span></legend>
          ${SOCIAL_PLATFORMS.map((sp) => `
          <div class="social-input-row">
            <label class="social-input-label" for="f-${sp.field}"><span class="micro">${esc(sp.label)}</span></label>
            <input class="input" id="f-${sp.field}" name="${sp.field}" type="text" inputmode="url" maxlength="300" autocomplete="off" spellcheck="false" value="${esc(initSocials[sp.key] || '')}" placeholder="${esc(sp.placeholder)}">
          </div>`).join('')}
        </fieldset>

        <fieldset class="field online-fields" id="onlineFields"${p.circle === 'online' ? '' : ' hidden'}>
          <legend class="visually-hidden">online details</legend>
          <span class="micro">online details</span>
          <div class="field">
            <label class="micro field-label" for="f-user">username</label>
            <input class="input" id="f-user" name="username" maxlength="60" autocomplete="off" value="${esc(p.onlineMeta.username)}" placeholder="@handle">
          </div>
          <div class="field">
            <label class="micro field-label" for="f-country-search">country / flag</label>
            <div class="country-picker" id="countryPicker">
              <input type="hidden" name="country" id="f-country" value="${esc(initCountry)}">
              <div class="country-box">
                <span class="country-lead" id="countryLead" aria-hidden="true">${initCountry ? flagHtml(initCountry) : '—'}</span>
                <input class="country-input" id="f-country-search" type="text" role="combobox"
                  aria-autocomplete="list" aria-expanded="false" aria-controls="countryListbox"
                  autocomplete="off" spellcheck="false" placeholder="country or code…"
                  value="${esc(initCountry ? countryName(initCountry) : '')}">
                <button class="country-clear" id="countryClear" type="button" aria-label="clear country"${initCountry ? '' : ' hidden'}>×</button>
              </div>
              <ul class="country-list" id="countryListbox" role="listbox" hidden></ul>
            </div>
          </div>
          <div class="field-row-2">
            <div class="field">
              <label class="micro field-label" for="f-platform">platform</label>
              <input class="input" id="f-platform" name="platform" list="platformList" maxlength="40" autocomplete="off" value="${esc(p.onlineMeta.platform)}" placeholder="discord">
            </div>
            <div class="field">
              <label class="micro field-label" for="f-tz">timezone</label>
              <input class="input" id="f-tz" name="timezone" list="tzList" maxlength="40" autocomplete="off" value="${esc(p.onlineMeta.timezone)}" placeholder="Asia/Manila">
            </div>
          </div>
          <p class="hint tz-preview" id="tzPreview" aria-live="polite"></p>
          <datalist id="platformList">${PLATFORMS.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
          <datalist id="tzList">${IANA_ZONES.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
        </fieldset>

        <p class="form-error" id="formError" role="alert"></p>

        <div class="panel-actions">
          <button class="link-btn" type="button" data-action="${existing ? 'open' : 'close'}"${existing ? ` data-id="${esc(existing.id)}"` : ''}>cancel</button>
          <div class="right">
            <button class="btn btn-primary" type="submit">${existing ? 'save changes' : 'add person'}</button>
          </div>
        </div>
      </form>`, { formMode: true });

    const form = $('#personForm', panel);
    const month = $('#f-month', form);
    const day = $('#f-day', form);
    const year = $('#f-year', form);
    const likesInput = $('#f-likes', form);
    const likesPreview = $('#likesPreview', form);
    const tzInput = $('#f-tz', form);
    const countryInput = $('#f-country', form);
    const tzPreview = $('#tzPreview', form);

    const sanitizeDigits = (el) => {
      const clean = el.value.replace(/\D+/g, '');
      if (el.value !== clean) el.value = clean;
    };
    const syncDayOptions = (preferredDay = null) => {
      const m = parseInt(month.value, 10);
      const yRaw = year.value.trim();
      const y = /^\d{4}$/.test(yRaw) ? parseInt(yRaw, 10) : null;
      const max = (m >= 1 && m <= 12) ? daysInMonth(m, y) : 31;
      const currentVal = preferredDay !== null ? preferredDay : parseInt(day.value, 10);
      let opts = '<option value="">day</option>';
      for (let d = 1; d <= max; d += 1) opts += `<option value="${d}">${d}</option>`;
      day.innerHTML = opts;
      day.value = (Number.isInteger(currentVal) && currentVal >= 1)
        ? String(Math.min(currentVal, max))
        : '';
    };
    const syncLikesPreview = () => {
      likesPreview.innerHTML = parseLikes(likesInput.value)
        .map((l) => `<span class="tag">${esc(l)}</span>`).join('');
    };
    const updateTzPreview = () => {
      if (!tzPreview) return;
      const raw = tzInput ? tzInput.value.trim() : '';
      const cc = countryInput ? countryInput.value.trim().toUpperCase() : '';
      const fallbackTz = cc && COUNTRY_TZ[cc] && isValidIana(COUNTRY_TZ[cc]) ? COUNTRY_TZ[cc] : '';
      tzPreview.classList.remove('is-warn');

      if (raw && isValidIana(raw)) {
        const t = timeIn(raw);
        tzPreview.innerHTML = t
          ? `their time · <span data-live-clock="${esc(raw)}">${esc(t)}</span>`
          : '';
        return;
      }
      if (raw) {
        const t = timeIn(raw);
        tzPreview.classList.add('is-warn');
        if (t) {
          tzPreview.innerHTML = `clock · <span data-live-clock="${esc(raw)}">${esc(t)}</span> · use iana zone for dst countdowns`;
        } else if (fallbackTz) {
          const ft = timeIn(fallbackTz);
          tzPreview.innerHTML = `unrecognized zone — countdowns use ${esc(fallbackTz)}${ft ? ` (<span data-live-clock="${esc(fallbackTz)}">${esc(ft)}</span>)` : ''}`;
        } else {
          tzPreview.textContent = 'unrecognized timezone — try an iana zone like Asia/Manila';
        }
        return;
      }
      if (fallbackTz) {
        const ft = timeIn(fallbackTz);
        tzPreview.innerHTML = `default · ${esc(fallbackTz)}${ft ? ` · <span data-live-clock="${esc(fallbackTz)}">${esc(ft)}</span>` : ''}`;
        return;
      }
      tzPreview.textContent = '';
    };

    formDirty = false;
    discardArmed = false;

    const markDirty = () => {
      formDirty = true;
      if (discardArmed) {
        discardArmed = false;
        $('#formError', form).textContent = '';
      }
    };

    syncDayOptions(p.birthDay ? Number(p.birthDay) : null);
    month.addEventListener('change', () => syncDayOptions());
    year.addEventListener('input', () => { sanitizeDigits(year); syncDayOptions(); });
    year.addEventListener('change', () => syncDayOptions());
    likesInput.addEventListener('input', syncLikesPreview);
    if (tzInput) {
      tzInput.addEventListener('input', updateTzPreview);
      tzInput.addEventListener('change', updateTzPreview);
    }
    syncLikesPreview();
    initCountryPicker(form, () => { markDirty(); updateTzPreview(); });
    updateTzPreview();

    form.addEventListener('change', (e) => {
      markDirty();
      if (e.target.getAttribute('aria-invalid') === 'true') {
        e.target.removeAttribute('aria-invalid');
        $('#formError', form).textContent = '';
      }
      if (e.target.name === 'circle') {
        const isOnline = e.target.value === 'online';
        $('#onlineFields', form).hidden = !isOnline;
        if (!isOnline && activeCountryClose) activeCountryClose();
      }
    });
    form.addEventListener('input', (e) => {
      markDirty();
      if (e.target.getAttribute('aria-invalid') === 'true') {
        e.target.removeAttribute('aria-invalid');
        $('#formError', form).textContent = '';
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitForm(form, existing);
    });
  }

  function initCountryPicker(form, onChange = () => {}) {
    const picker = $('#countryPicker', form);
    const box = $('.country-box', picker);
    const hidden = $('#f-country', picker);
    const input = $('#f-country-search', picker);
    const lead = $('#countryLead', picker);
    const clearBtn = $('#countryClear', picker);
    const listbox = $('#countryListbox', picker);
    const tzInput = $('#f-tz', form);

    let matches = COUNTRIES;
    let activeIdx = -1;
    let autoTz = (hidden.value && tzInput && tzInput.value.trim() === (COUNTRY_TZ[hidden.value] || ''))
      ? tzInput.value.trim()
      : '';

    const selectCountry = (code) => {
      const valid = COUNTRY_SET.has(code) ? code : '';
      const changed = hidden.value !== valid;
      hidden.value = valid;
      lead.innerHTML = valid ? flagHtml(valid) : '—';
      input.value = valid ? countryName(valid) : '';
      clearBtn.hidden = !valid;
      if (changed && tzInput) {
        const cur = tzInput.value.trim();
        if (!cur || cur === autoTz) {
          const nextTz = valid ? (COUNTRY_TZ[valid] || '') : '';
          tzInput.value = nextTz;
          autoTz = nextTz;
        }
      }
      if (changed) onChange();
      closeList(false);
    };

    const renderOptions = (query) => {
      matches = searchCountries(query);
      if (!matches.length) {
        activeIdx = -1;
        listbox.innerHTML = '<li class="country-empty" role="presentation">no matching country</li>';
        return;
      }
      const selIndex = hidden.value ? matches.findIndex((m) => m.code === hidden.value) : -1;
      activeIdx = query ? 0 : (selIndex !== -1 ? selIndex : 0);
      listbox.innerHTML = matches.map((c, i) => `
        <li class="country-opt${i === activeIdx ? ' is-active' : ''}" id="copt-${c.code}"
          role="option" data-code="${c.code}" aria-selected="${c.code === hidden.value}">
          ${flagHtml(c.code)}
          <span class="country-opt-name">${esc(c.name)}</span>
          <span class="micro">${c.code}</span>
        </li>`).join('');
      syncHighlight();
    };

    const syncHighlight = () => {
      const opts = $$('.country-opt', listbox);
      opts.forEach((o, i) => o.classList.toggle('is-active', i === activeIdx));
      const cur = opts[activeIdx];
      if (cur) {
        input.setAttribute('aria-activedescendant', cur.id);
        if (cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    };

    const openList = (query = '') => {
      renderOptions(query);
      const rect = box.getBoundingClientRect();
      const spaceBelow = innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      listbox.classList.toggle('country-list--up', spaceBelow < 210 && spaceAbove > spaceBelow);
      listbox.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (spaceBelow < 210 && spaceAbove < 210 && listbox.scrollIntoView) {
        listbox.scrollIntoView({ block: 'nearest' });
      }
    };

    const closeList = (restore = true) => {
      const wasOpen = !listbox.hidden;
      listbox.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      if (restore) {
        const typed = input.value.trim();
        if (!typed) {
          selectCountry('');
        } else {
          const upper = typed.toUpperCase();
          const alias = COUNTRY_ALIASES[upper] || (COUNTRY_SET.has(upper) ? upper : '');
          const exactName = COUNTRIES.find((c) => c.name.toLowerCase() === typed.toLowerCase());
          if (alias) selectCountry(alias);
          else if (exactName) selectCountry(exactName.code);
          else input.value = hidden.value ? countryName(hidden.value) : '';
        }
      }
      return wasOpen;
    };

    activeCountryClose = () => closeList(true);

    input.addEventListener('focus', () => {
      openList('');
      if (input.value && input.select) input.select();
    });
    input.addEventListener('click', () => { if (listbox.hidden) openList(''); });
    input.addEventListener('input', () => {
      if (!input.value.trim()) {
        hidden.value = '';
        lead.innerHTML = '—';
        clearBtn.hidden = true;
      }
      openList(input.value);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (listbox.hidden) { openList(''); return; }
        if (matches.length) { activeIdx = (activeIdx + 1) % matches.length; syncHighlight(); }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (listbox.hidden) { openList(''); return; }
        if (matches.length) { activeIdx = (activeIdx - 1 + matches.length) % matches.length; syncHighlight(); }
      } else if (e.key === 'Enter' && !listbox.hidden) {
        e.preventDefault();
        if (matches[activeIdx]) selectCountry(matches[activeIdx].code);
        else closeList(true);
      }
    });

    input.addEventListener('blur', () => {
      setTimeout(() => {
        if (!picker.contains(document.activeElement)) closeList(true);
      }, 0);
    });

    listbox.addEventListener('mousedown', (e) => {
      const opt = e.target.closest('[data-code]');
      if (!opt) return;
      e.preventDefault();
      selectCountry(opt.dataset.code);
    });

    clearBtn.addEventListener('click', () => {
      selectCountry('');
      input.focus();
    });
  }

  function submitForm(form, existing) {
    const fd = new FormData(form);
    const get = (k) => String(fd.get(k) ?? '').trim();
    const err = $('#formError', form);
    $$('[aria-invalid]', form).forEach((n) => n.removeAttribute('aria-invalid'));

    const fail = (field, message) => {
      err.textContent = message;
      const el = form.elements[field];
      const node = el && (el instanceof RadioNodeList ? el[0] : el);
      if (node) {
        if (!(el instanceof RadioNodeList)) node.setAttribute('aria-invalid', 'true');
        node.focus();
      }
      return false;
    };

    const name = get('name');
    const circle = get('circle');
    const m = parseInt(get('birthMonth'), 10);
    const d = parseInt(get('birthDay'), 10);
    const yRaw = get('birthYear');
    const y = yRaw ? parseInt(yRaw, 10) : null;
    const today = startOfToday();
    const thisYear = today.getFullYear();

    if (!name) return fail('name', 'a name is required.');
    if (!CIRCLES[circle]) return fail('circle', 'pick a circle.');
    if (!m) return fail('birthMonth', 'pick a birth month.');
    if (yRaw && (!Number.isFinite(y) || y < 1900 || y > thisYear)) {
      return fail('birthYear', `year must be between 1900 and ${thisYear}.`);
    }
    const dim = daysInMonth(m, y);
    if (!d) return fail('birthDay', 'pick a birth day.');
    if (d < 1 || d > dim) {
      return fail('birthDay', `${MONTHS[m - 1]} has ${dim} days${y ? ` in ${y}` : ''}.`);
    }
    if (y && new Date(y, m - 1, d) > today) return fail('birthDay', 'that date is in the future.');

    const nextSocials = {};
    for (const sp of SOCIAL_PLATFORMS) {
      const rawUrl = get(sp.field);
      if (!rawUrl) continue;
      const normalizedUrl = normalizeSocialUrl(rawUrl);
      if (!normalizedUrl) {
        return fail(sp.field, `enter a valid http(s) url for ${sp.label}.`);
      }
      nextSocials[sp.key] = normalizedUrl;
    }

    const nextOnlineMeta = circle === 'online'
      ? {
        ...(existing && existing.onlineMeta ? existing.onlineMeta : {}),
        username: get('username'), platform: get('platform'), timezone: get('timezone'), country: get('country'),
      }
      : (existing && existing.onlineMeta ? { ...existing.onlineMeta } : {});
    const wishedChecked = Boolean(fd.get('wishedThisYear'));
    const targetYear = currentYearFor({ circle, onlineMeta: nextOnlineMeta }, new Date());
    const person = normalizePerson({
      ...(existing || {}),
      id: existing ? existing.id : uid(),
      name, circle,
      birthMonth: m, birthDay: d, birthYear: y,
      description: get('description'),
      likes: get('likes'),
      favoriteFood: get('favoriteFood'),
      giftIdeas: get('giftIdeas'),
      wishedYear: wishedChecked ? targetYear : null,
      socials: nextSocials,
      onlineMeta: nextOnlineMeta,
    });
    if (!person) return fail('name', 'something looks off — please check the fields.');

    upsert(person);
    closeModal();
    renderPage({ animate: false });
    toast(existing ? 'changes saved' : `${person.name} added`);
    return true;
  }

  /* ---------- Import / export ---------- */
  function exportData() {
    if (!state.people.length) {
      toast('nothing to export yet');
      return;
    }
    const exportedAt = new Date().toISOString();
    const payload = {
      app: 'birthday-tracker',
      version: VERSION,
      exportedAt,
      people: state.people,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const t = new Date();
    a.href = url;
    a.download = `birthdays-${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    store.set(KEYS.lastExportAt, exportedAt);
    updateBackupStatus();
    toast(`exported ${plural(state.people.length, 'person', 'people')}`);
  }

  function icsEscape(v) {
    return String(v ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/\r\n|\r|\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  const utf8Encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;

  // RFC 5545 line folding: max 75 UTF-8 octets per line, continued with CRLF + single space.
  function foldIcsLine(line) {
    const byteLen = (s) => (utf8Encoder ? utf8Encoder.encode(s).length : s.length);
    if (byteLen(line) <= 75) return line;
    const out = [];
    let cur = '';
    let limit = 75;
    for (const ch of line) {
      if (byteLen(cur + ch) > limit) {
        out.push(cur);
        cur = ' ' + ch;
        limit = 75;
      } else {
        cur += ch;
      }
    }
    if (cur) out.push(cur);
    return out.join('\r\n');
  }

  function formatIcsDate(year, month, day) {
    return `${year}${pad2(month)}${pad2(day)}`;
  }

  function formatIcsNextDay(year, month, day) {
    const d = new Date(Date.UTC(year, month - 1, day + 1));
    return formatIcsDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  function formatIcsStamp(date) {
    return `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`;
  }

  function buildIcsEvent(p, now, stamp) {
    const n = nextBirthday(p, now, null);
    const isLeapBirthday = p.birthMonth === 2 && p.birthDay === 29;
    const dtStart = formatIcsDate(n.year, n.month, n.day);
    const dtEnd = formatIcsNextDay(n.year, n.month, n.day);
    // Feb 29 uses BYMONTH=2;BYMONTHDAY=-1 (last day of Feb: Feb 29 in leap years, Feb 28 in common years).
    const rrule = isLeapBirthday
      ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'
      : 'RRULE:FREQ=YEARLY';
    const uidSafe = String(p.id).replace(/[^A-Za-z0-9._-]/g, '_');

    const descParts = [`Circle: ${CIRCLES[p.circle].label}`];
    if (p.birthYear) descParts.push(`Born: ${p.birthYear}`);
    if (isLeapBirthday) descParts.push('Leap-day birthday (Feb 29; observed Feb 28 in common years).');
    if (p.description) descParts.push(p.description);
    if (p.likes.length) descParts.push(`Likes: ${p.likes.join(', ')}`);
    if (p.favoriteFood) descParts.push(`Favorite food: ${p.favoriteFood}`);
    const gifts = personGiftIdeas(p);
    if (gifts.length) descParts.push(`Gift ideas: ${gifts.join(', ')}`);
    if (p.circle === 'online') {
      const online = onlineInline(p);
      if (online) descParts.push(`Online: ${online}`);
    }

    return [
      'BEGIN:VEVENT',
      `UID:${uidSafe}@birthday-tracker`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      rrule,
      `SUMMARY:${icsEscape(`${p.name}'s birthday`)}`,
      `DESCRIPTION:${icsEscape(descParts.join('\n'))}`,
      `CATEGORIES:${icsEscape(CIRCLES[p.circle].title)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ].map(foldIcsLine);
  }

  function exportIcs(peopleList = state.people, singlePerson = null) {
    if (!peopleList.length) {
      toast('nothing to export yet');
      return;
    }
    const now = new Date();
    const stamp = formatIcsStamp(now);
    const calName = singlePerson ? `${singlePerson.name}'s birthday` : 'Birthdays';
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      `PRODID:-//birthday-tracker//v${VERSION}//EN`,
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      foldIcsLine(`X-WR-CALNAME:${icsEscape(calName)}`),
    ];
    for (const p of peopleList) lines.push(...buildIcsEvent(p, now, stamp));
    lines.push('END:VCALENDAR', '');

    let filename;
    if (singlePerson) {
      const slug = singlePerson.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'person';
      filename = `${slug}-birthday.ics`;
    } else {
      filename = `birthdays-${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}.ics`;
    }
    downloadText(filename, lines.join('\r\n'), 'text/calendar;charset=utf-8');
    toast(singlePerson
      ? `exported ${singlePerson.name} (.ics)`
      : `exported ${plural(peopleList.length, 'birthday')} (.ics)`);
  }

  function personSignature(p) {
    return JSON.stringify({
      id: p.id,
      name: p.name,
      circle: p.circle,
      birthMonth: p.birthMonth,
      birthDay: p.birthDay,
      birthYear: p.birthYear ?? null,
      description: p.description || '',
      likes: p.likes || [],
      favoriteFood: p.favoriteFood || '',
      giftIdeas: personGiftIdeas(p),
      wishedYear: personWishedYear(p),
      socials: parseSocials(p.socials),
      onlineMeta: p.circle === 'online'
        ? {
          username: p.onlineMeta?.username || '',
          platform: p.onlineMeta?.platform || '',
          timezone: p.onlineMeta?.timezone || '',
          country: p.onlineMeta?.country || '',
        }
        : {},
    });
  }

  function downloadText(filename, content, type = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openImportModal() {
    if (!pendingImport) return;
    const {
      incoming, invalidCount, dupInFileCount, newCount, updatedCount, unchangedCount,
    } = pendingImport;
    activeDetailId = null;
    const dupTotal = updatedCount + unchangedCount + dupInFileCount;
    const metaBits = [];
    if (updatedCount) metaBits.push(`${updatedCount} updated`);
    if (unchangedCount) metaBits.push(`${unchangedCount} identical`);
    if (dupInFileCount) metaBits.push(`${dupInFileCount} dup in file`);
    if (invalidCount) metaBits.push(`${invalidCount} invalid skipped`);

    const previewHtml = `
      <div class="import-preview" aria-label="import summary">
        <div class="import-stat"><span class="import-stat-num">${newCount}</span><span class="micro">new</span></div>
        <div class="import-stat"><span class="import-stat-num">${dupTotal}</span><span class="micro">updated / dup</span></div>
        <div class="import-stat"><span class="import-stat-num">${invalidCount}</span><span class="micro">skipped</span></div>
      </div>
      ${metaBits.length ? `<p class="micro import-meta">${esc(metaBits.join(' · '))}</p>` : ''}`;

    if (corruptedRaw !== null) {
      openModal(`
        <div class="panel-head">
          <span class="micro">import preview</span>
          <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
        </div>
        <h2 class="panel-title" id="modalTitle">import ${esc(plural(incoming.length, 'person', 'people'))}?</h2>
        <p class="lede" style="margin-top:.75rem">your browser currently has unreadable data at <code>${esc(KEYS.people)}</code>. review the summary before replacing storage.</p>
        ${previewHtml}
        <div class="inline-confirm inline-confirm--modal" id="importReplaceConfirm" hidden>
          <span class="micro">overwrite corrupted storage with ${esc(plural(incoming.length, 'imported entry', 'imported entries'))}?</span>
          <div class="inline-confirm-actions">
            <button class="link-btn" type="button" data-action="import-replace-cancel">cancel</button>
            <button class="btn btn-primary btn-sm" type="button" data-action="import-replace-confirm">confirm replace</button>
          </div>
        </div>
        <div class="panel-actions">
          <button class="link-btn" type="button" data-action="close">cancel</button>
          <div class="right">
            <button class="btn btn-primary" type="button" data-action="import-replace">replace storage</button>
          </div>
        </div>`, { focus: '[data-action="close"]' });
      return;
    }

    if (!state.people.length) {
      openModal(`
        <div class="panel-head">
          <span class="micro">import preview</span>
          <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
        </div>
        <h2 class="panel-title" id="modalTitle">import ${esc(plural(incoming.length, 'person', 'people'))}</h2>
        <p class="lede" style="margin-top:.75rem">review the parsed entries below before adding them to this browser.</p>
        ${previewHtml}
        <div class="panel-actions">
          <button class="link-btn" type="button" data-action="close">cancel</button>
          <div class="right">
            <button class="btn btn-primary" type="button" data-action="import-merge">confirm import</button>
          </div>
        </div>`, { focus: '[data-action="import-merge"]' });
      return;
    }

    openModal(`
      <div class="panel-head">
        <span class="micro">import preview</span>
        <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
      </div>
      <h2 class="panel-title" id="modalTitle">import ${esc(plural(incoming.length, 'person', 'people'))}</h2>
      <p class="lede" style="margin-top:.75rem">you currently have ${esc(plural(state.people.length, 'person', 'people'))} saved. merge keeps existing entries; replace wipes them first.</p>
      ${previewHtml}
      <div class="inline-confirm inline-confirm--modal" id="importReplaceConfirm" hidden>
        <span class="micro">replace all ${esc(plural(state.people.length, 'existing entry', 'existing entries'))} with ${incoming.length} imported?</span>
        <div class="inline-confirm-actions">
          <button class="link-btn" type="button" data-action="import-replace-cancel">cancel</button>
          <button class="btn btn-primary btn-sm" type="button" data-action="import-replace-confirm">confirm replace</button>
        </div>
      </div>
      <div class="panel-actions">
        <button class="link-btn" type="button" data-action="import-replace">replace all</button>
        <div class="right">
          <button class="link-btn" type="button" data-action="close">cancel</button>
          <button class="btn btn-primary" type="button" data-action="import-merge">confirm merge</button>
        </div>
      </div>`, { focus: '[data-action="import-merge"]' });
  }

  function importFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const raw = Array.isArray(data) ? data : (data && Array.isArray(data.people) ? data.people : null);
        if (!raw) throw new Error('shape');
        const normalized = raw.map((r) => normalizePerson(r)).filter(Boolean);
        const deduped = Array.from(new Map(normalized.map((p) => [p.id, p])).values());
        const invalidCount = raw.length - normalized.length;
        const dupInFileCount = normalized.length - deduped.length;
        if (!deduped.length) {
          toast('no valid entries found in file');
          return;
        }
        const existingMap = new Map(state.people.map((p) => [p.id, p]));
        let newCount = 0;
        let updatedCount = 0;
        let unchangedCount = 0;
        for (const p of deduped) {
          const prev = existingMap.get(p.id);
          if (!prev) newCount += 1;
          else if (personSignature(prev) === personSignature(p)) unchangedCount += 1;
          else updatedCount += 1;
        }
        pendingImport = {
          incoming: deduped,
          invalidCount,
          dupInFileCount,
          newCount,
          updatedCount,
          unchangedCount,
        };
        openImportModal();
      } catch {
        toast('import failed — not a valid export');
      }
    };
    reader.onerror = () => toast('could not read that file');
    reader.readAsText(file);
  }

  /* ---------- Sample data ---------- */
  function sampleData() {
    const t = startOfToday();
    const rel = (offset) => {
      const d = new Date(t);
      d.setDate(d.getDate() + offset);
      if (d.getMonth() === 1 && d.getDate() === 29) d.setDate(28);
      return { birthMonth: d.getMonth() + 1, birthDay: d.getDate() };
    };
    return [
      { name: 'Mama Lourdes', circle: 'family', ...rel(0), birthYear: 1968,
        description: 'Runs the family group chat with an iron fist and a great many flower stickers. Makes the best leche flan in the province.',
        likes: ['gardening', 'teleseryes', 'karaoke'], favoriteFood: 'Kare-kare' },
      { name: 'Kuya Migs', circle: 'family', ...rel(9), birthYear: 1994,
        description: 'Older brother, amateur barista, professional over-explainer of espresso ratios.',
        likes: ['coffee', 'cycling', 'vinyl'], favoriteFood: 'Sinigang' },
      { name: 'Lola Ising', circle: 'family', birthMonth: 3, birthDay: 2, birthYear: 1941,
        description: 'Eighty-something and still wins every game of pusoy dos. Tell her about your grades; she remembers.',
        likes: ['crosswords', 'radio dramas'], favoriteFood: 'Bibingka' },
      { name: 'Tita Bing', circle: 'family', ...rel(47), birthYear: null,
        description: 'Brings a suspicious amount of tupperware to every party and somehow leaves with more.',
        likes: ['baking', 'puzzles'], favoriteFood: 'Pancit' },
      { name: 'Andrea Cruz', circle: 'friends', ...rel(3), birthYear: 1999,
        description: 'Met in first-year physics. Still owes me a calculator; I still owe her a ride to the airport.',
        likes: ['film photography', 'matcha', 'bouldering'], favoriteFood: 'Ramen' },
      { name: 'Josh Tan', circle: 'friends', birthMonth: 2, birthDay: 29, birthYear: 1996,
        description: 'A leapling. Technically celebrates a real birthday once every four years and never lets us forget it.',
        likes: ['board games', 'basketball'], favoriteFood: 'Chicken inasal' },
      { name: 'Sam Rivera', circle: 'friends', ...rel(21), birthYear: null,
        description: 'Neighbor turned friend after the great power outage of 2022 and a shared bag of candles.',
        likes: ['houseplants', 'jazz'], favoriteFood: 'Tacos' },
      { name: 'pixelmoth', circle: 'online', ...rel(5), birthYear: 2001,
        description: 'Duo partner since the ranked grind. Insanely good at clutches, terrible at sleeping before 4am.',
        likes: ['valorant', 'lofi', 'cats'], favoriteFood: 'Takoyaki',
        onlineMeta: { username: 'pixelmoth', platform: 'Discord', timezone: 'Asia/Tokyo', country: 'JP' } },
      { name: 'Lena', circle: 'online', ...rel(-20), birthYear: null,
        description: 'Builds absurd redstone machines and explains them with infinite patience.',
        likes: ['minecraft', 'synthwave'], favoriteFood: 'Pierogi',
        onlineMeta: { username: 'lenacraft', platform: 'Minecraft', timezone: 'Europe/Warsaw', country: 'PL' } },
      { name: 'Oskar', circle: 'online', birthMonth: 7, birthDay: 14, birthYear: 1998,
        description: 'Co-op partner for every survival game released since 2019. Always the one carrying the map.',
        likes: ['survival games', 'metal', 'hiking'], favoriteFood: 'Poutine',
        onlineMeta: { username: 'oskr', platform: 'Steam', timezone: 'America/Toronto', country: 'CA' } },
    ].map((r) => normalizePerson(r)).filter(Boolean);
  }

  /* ---------- Theme ---------- */
  const themeChoice = () => {
    const v = store.get(KEYS.theme, 'system');
    return ['light', 'dark', 'system'].includes(v) ? v : 'system';
  };
  const resolveDark = (choice) => choice === 'dark' || (choice === 'system' && darkScheme.matches);

  function syncTzModeButtons() {
    $$('[data-tz-mode]').forEach((b) => {
      const active = b.dataset.tzMode === state.tzMode;
      b.setAttribute('aria-checked', String(active));
      b.tabIndex = active ? 0 : -1;
    });
  }

  function syncThemeButtons() {
    const choice = themeChoice();
    $$('[data-theme]').forEach((b) => {
      const active = b.dataset.theme === choice;
      b.setAttribute('aria-checked', String(active));
      b.tabIndex = active ? 0 : -1;
    });
  }

  function applyTheme(origin) {
    const root = document.documentElement;
    const dark = resolveDark(themeChoice());
    syncThemeButtons();
    if (root.classList.contains('dark') === dark) return;

    const flip = () => {
      root.classList.toggle('dark', dark);
      const meta = $('#themeColor');
      if (meta) meta.setAttribute('content', dark ? '#0c0c0f' : '#ffffff');
    };

    if (reduceMotion.matches) { flip(); return; }

    if (document.startViewTransition && origin) {
      const { x, y } = origin;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(flip);
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 540, easing: EASE, pseudoElement: '::view-transition-new(root)' },
        );
      }).catch(() => {});
      return;
    }

    root.classList.add('theming');
    flip();
    setTimeout(() => root.classList.remove('theming'), 520);
  }

  function originFrom(e, el) {
    if (e && (e.clientX || e.clientY)) return { x: e.clientX, y: e.clientY };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* ---------- Mobile menu ---------- */
  const menuBtn = () => $('.menu-btn');
  function resetClearConfirm() {
    const box = $('#clearAllConfirm');
    if (box) box.hidden = true;
  }

  function setMenu(open, { restoreFocus = false } = {}) {
    const wasOpen = document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    const main = $('#main');
    if (main) main.inert = open;
    const b = menuBtn();
    if (b) {
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'close' : 'menu';
    }
    if (!open) {
      resetClearConfirm();
      if (restoreFocus && wasOpen && isVisibleFocusable(b)) {
        b.focus({ preventScroll: true });
      }
      return;
    }
    if (!wasOpen) {
      const sidebar = $('#sidebar');
      const target = ($('.nav-item.is-active', sidebar) && isVisibleFocusable($('.nav-item.is-active', sidebar))
        ? $('.nav-item.is-active', sidebar)
        : $$(FOCUSABLE, sidebar).find(isVisibleFocusable));
      if (target) target.focus({ preventScroll: true });
    }
  }

  /* ---------- Clipboard ---------- */
  function copyText(text, label = text) {
    const done = (ok) => toast(ok ? `copied ${label}` : 'could not copy');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true), () => done(fallbackCopy(text)));
    } else {
      done(fallbackCopy(text));
    }
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /* ---------- Toast & Undo ---------- */
  let toastTimer = null;
  let toastActionFn = null;
  let pendingUndo = null;

  function clearPendingUndo() {
    pendingUndo = null;
    toastActionFn = null;
  }

  function undoLastAction() {
    if (!pendingUndo || corruptedRaw !== null) return;
    const action = pendingUndo;
    clearPendingUndo();
    if (action.kind === 'clear-all') {
      if (state.people.length) return;
      state.people = action.people;
      state.query = action.query || '';
      state.country = action.country || '';
      savePeople();
      renderPage({ animate: false });
      toast(`restored ${plural(action.people.length, 'person', 'people')}`);
      return;
    }
    const { person, index } = action;
    if (byId(person.id)) return;
    const insertAt = Math.max(0, Math.min(index, state.people.length));
    state.people.splice(insertAt, 0, person);
    savePeople();
    renderPage({ animate: false });
    toast(`restored ${person.name}`);
  }

  function toast(message, { actionLabel = null, onAction = null, duration = 2400 } = {}) {
    const el = $('#toast');
    clearTimeout(toastTimer);
    toastActionFn = onAction || null;
    if (!onAction) pendingUndo = null;

    if (actionLabel && onAction) {
      el.innerHTML = `<span class="toast-msg">${esc(message)}</span><button class="toast-action" type="button" data-action="toast-action">${esc(actionLabel)}</button>`;
      el.classList.add('has-action', 'show');
    } else {
      el.classList.remove('has-action');
      el.innerHTML = `<span class="toast-msg">${esc(message)}</span>`;
      el.classList.add('show');
    }

    toastTimer = setTimeout(() => {
      el.classList.remove('show', 'has-action');
      clearPendingUndo();
    }, duration);
  }

  /* ---------- Events ---------- */
  document.addEventListener('mousedown', (e) => {
    overlayDown = Boolean(e.target && e.target.matches && e.target.matches('[data-overlay]'));
  });

  document.addEventListener('click', (e) => {
    const t = e.target;

    if (activeCountryClose && !t.closest('#countryPicker')) activeCountryClose();

    if (t.matches('[data-overlay]')) {
      const shouldClose = overlayDown;
      overlayDown = false;
      if (shouldClose) requestCloseModal();
      return;
    }
    overlayDown = false;

    const countryChip = t.closest('[data-country]');
    if (countryChip) {
      const code = countryChip.dataset.country;
      state.country = state.country === code ? '' : code;
      renderResults();
      return;
    }

    const copyBtn = t.closest('[data-copy]');
    if (copyBtn) { copyText(copyBtn.dataset.copy); return; }

    const open = t.closest('[data-open]');
    if (open) { openDetail(open.dataset.open); return; }

    const tzModeBtn = t.closest('[data-tz-mode]');
    if (tzModeBtn) {
      const next = tzModeBtn.dataset.tzMode === 'local' ? 'local' : 'their';
      if (next !== state.tzMode) {
        const inModal = Boolean(modalEl && modalEl.contains(tzModeBtn));
        state.tzMode = next;
        store.set(KEYS.tzMode, state.tzMode);
        syncTzModeButtons();
        renderPage({ animate: false });
        if (activeDetailId) {
          openDetail(activeDetailId, inModal ? { focus: `[data-tz-mode="${state.tzMode}"]` } : undefined);
        }
      }
      return;
    }

    const themeBtn = t.closest('[data-theme]');
    if (themeBtn) {
      store.set(KEYS.theme, themeBtn.dataset.theme);
      applyTheme(originFrom(e, themeBtn));
      return;
    }

    const viewBtn = t.closest('[data-view]');
    if (viewBtn) {
      const wasMenuOpen = document.body.classList.contains('menu-open');
      state.view = viewBtn.dataset.view;
      store.set(KEYS.view, state.view);
      setMenu(false);
      renderPage({ animate: true });
      if (wasMenuOpen) $('#main')?.focus({ preventScroll: true });
      return;
    }

    const sortBtn = t.closest('[data-sort]');
    if (sortBtn) {
      state.sort = sortBtn.dataset.sort;
      store.set(KEYS.sort, state.sort);
      $$('[data-sort]').forEach((b) => {
        const active = b === sortBtn;
        b.setAttribute('aria-checked', String(active));
        b.tabIndex = active ? 0 : -1;
      });
      renderResults();
      return;
    }

    const navLink = t.closest('#circleNav a, .topbar .brand');
    if (navLink) {
      const wasMenuOpen = document.body.classList.contains('menu-open');
      setMenu(false);
      if (wasMenuOpen) $('#main')?.focus({ preventScroll: true });
      return;
    }

    const action = t.closest('[data-action]');
    if (!action) return;
    const id = action.dataset.id;

    switch (action.dataset.action) {
      case 'add':
        if (corruptedRaw !== null) { toast('resolve corrupted storage first'); break; }
        setMenu(false);
        openForm();
        break;
      case 'toggle-view':
        state.view = state.view === 'calendar' ? 'upcoming' : 'calendar';
        store.set(KEYS.view, state.view);
        setMenu(false);
        renderPage({ animate: true });
        break;
      case 'add-month': {
        if (corruptedRaw !== null) { toast('resolve corrupted storage first'); break; }
        const m = parseInt(action.dataset.month, 10);
        setMenu(false);
        openForm(null, { birthMonth: (m >= 1 && m <= 12) ? m : '' });
        break;
      }
      case 'shortcuts':
        setMenu(false);
        openShortcutsModal();
        break;
      case 'toggle-sound':
        soundEnabled = !soundEnabled;
        store.set(KEYS.sound, soundEnabled ? 'on' : 'off');
        syncSoundButtons();
        if (soundEnabled) playClick();
        break;
      case 'edit': openForm(id); break;
      case 'open': requestCloseModal(() => openDetail(id)); break;
      case 'delete': confirmDelete(id); break;
      case 'confirm-delete': {
        const idx = state.people.findIndex((x) => x.id === id);
        if (idx === -1) break;
        const snapshot = clonePerson(state.people[idx]);
        removePerson(id);
        closeModal();
        renderPage({ animate: false });
        pendingUndo = { kind: 'delete', person: snapshot, index: idx };
        toast(`${snapshot.name} removed`, { actionLabel: 'undo', onAction: undoLastAction, duration: 5500 });
        break;
      }
      case 'toast-action': {
        const fn = toastActionFn;
        if (fn) fn();
        break;
      }
      case 'toggle-wished': {
        const p = byId(id);
        if (!p) break;
        const now = new Date();
        const year = currentYearFor(p, now);
        const nextWished = !isWishedThisYear(p, now);
        const updated = clonePerson(p);
        if (nextWished) updated.wishedYear = year;
        else delete updated.wishedYear;
        upsert(updated);
        renderPage({ animate: false });
        openDetail(updated.id, { focus: '[data-action="toggle-wished"]' });
        toast(nextWished ? `marked wished for ${year}` : `cleared wished for ${year}`);
        break;
      }
      case 'close': requestCloseModal(); break;
      case 'menu': {
        const isOpen = document.body.classList.contains('menu-open');
        setMenu(!isOpen, { restoreFocus: isOpen });
        break;
      }
      case 'export': setMenu(false); exportData(); break;
      case 'export-ics': setMenu(false); exportIcs(); break;
      case 'export-ics-person': {
        const p = byId(id);
        if (p) exportIcs([p], p);
        break;
      }
      case 'import': setMenu(false); $('#importFile').click(); break;
      case 'clear-all': {
        const box = $('#clearAllConfirm');
        const prompt = $('#clearAllPrompt');
        if (!box) break;
        const willShow = box.hidden;
        if (prompt) prompt.textContent = `remove all ${plural(state.people.length, 'entry', 'entries')}?`;
        box.hidden = !willShow;
        if (willShow) $('[data-action="clear-all-cancel"]', box)?.focus({ preventScroll: true });
        break;
      }
      case 'clear-all-cancel':
        resetClearConfirm();
        $('[data-action="clear-all"]')?.focus({ preventScroll: true });
        break;
      case 'clear-all-confirm': {
        const snapshot = state.people.map(clonePerson);
        const prevQuery = state.query;
        const prevCountry = state.country;
        state.people = [];
        state.query = '';
        state.country = '';
        savePeople();
        setMenu(false);
        renderPage({ animate: true });
        if (snapshot.length) {
          pendingUndo = { kind: 'clear-all', people: snapshot, query: prevQuery, country: prevCountry };
          toast('all entries cleared', { actionLabel: 'undo', onAction: undoLastAction, duration: 5500 });
        } else {
          toast('all entries cleared');
        }
        break;
      }
      case 'import-merge': {
        if (!pendingImport) break;
        const { incoming, invalidCount } = pendingImport;
        clearPendingUndo();
        const map = new Map(state.people.map((p) => [p.id, p]));
        incoming.forEach((p) => map.set(p.id, p));
        state.people = Array.from(map.values());
        savePeople();
        closeModal();
        renderPage({ animate: true });
        toast(`imported ${incoming.length}${invalidCount ? ` · skipped ${invalidCount}` : ''}`);
        break;
      }
      case 'import-replace': {
        const box = $('#importReplaceConfirm');
        if (!box) break;
        box.hidden = false;
        $('[data-action="import-replace-cancel"]', box)?.focus({ preventScroll: true });
        break;
      }
      case 'import-replace-cancel': {
        const box = $('#importReplaceConfirm');
        if (box) box.hidden = true;
        $('[data-action="import-replace"]')?.focus({ preventScroll: true });
        break;
      }
      case 'import-replace-confirm': {
        if (!pendingImport) break;
        const { incoming, invalidCount } = pendingImport;
        clearPendingUndo();
        corruptedRaw = null;
        state.people = incoming;
        state.query = '';
        state.country = '';
        savePeople();
        closeModal();
        renderPage({ animate: true });
        toast(`replaced with ${plural(incoming.length, 'person', 'people')}${invalidCount ? ` · skipped ${invalidCount}` : ''}`);
        break;
      }
      case 'copy-corrupted':
        if (corruptedRaw !== null) copyText(corruptedRaw, 'raw data');
        break;
      case 'download-corrupted':
        if (corruptedRaw !== null) {
          downloadText('birthdays-corrupted-raw.txt', corruptedRaw);
          toast('downloaded raw backup');
        }
        break;
      case 'reset-corrupted': {
        const box = $('#corruptedResetConfirm');
        if (!box) break;
        box.hidden = false;
        $('[data-action="reset-corrupted-cancel"]', box)?.focus({ preventScroll: true });
        break;
      }
      case 'reset-corrupted-cancel': {
        const box = $('#corruptedResetConfirm');
        if (box) box.hidden = true;
        $('[data-action="reset-corrupted"]')?.focus({ preventScroll: true });
        break;
      }
      case 'reset-corrupted-confirm':
        clearPendingUndo();
        corruptedRaw = null;
        state.people = [];
        savePeople();
        renderPage({ animate: true });
        toast('storage reset');
        break;
      case 'clear-filters': {
        state.query = '';
        state.country = '';
        const searchInput = $('#search');
        if (searchInput) searchInput.value = '';
        renderResults();
        if (searchInput) searchInput.focus({ preventScroll: true });
        break;
      }
      case 'sample':
        if (corruptedRaw !== null) { toast('resolve corrupted storage first'); break; }
        clearPendingUndo();
        state.people = sampleData();
        savePeople();
        renderPage({ animate: true });
        toast('sample data loaded');
        break;
      default: break;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'search') {
      state.query = e.target.value;
      renderResults();
    }
  });

  $('#importFile').addEventListener('change', (e) => {
    importFile(e.target.files && e.target.files[0]);
    e.target.value = '';
  });

  document.addEventListener('keydown', (e) => {
    // ARIA radiogroup roving arrow keys (theme & sort segmented controls)
    const radio = e.target.closest('[role="radiogroup"] [role="radio"]');
    if (radio && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      const group = radio.closest('[role="radiogroup"]');
      const radios = $$('[role="radio"]', group);
      const idx = radios.indexOf(radio);
      if (idx !== -1) {
        e.preventDefault();
        const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
        const next = radios[(idx + dir + radios.length) % radios.length];
        next.focus();
        next.click();
      }
      return;
    }

    if (e.key === 'Escape') {
      if (activeCountryClose && activeCountryClose()) { e.preventDefault(); return; }
      if (modalEl) { e.preventDefault(); requestCloseModal(); return; }
      const clearConfirm = $('#clearAllConfirm');
      if (clearConfirm && !clearConfirm.hidden) {
        e.preventDefault();
        resetClearConfirm();
        $('[data-action="clear-all"]')?.focus({ preventScroll: true });
        return;
      }
      const corruptedConfirm = $('#corruptedResetConfirm');
      if (corruptedConfirm && !corruptedConfirm.hidden) {
        e.preventDefault();
        corruptedConfirm.hidden = true;
        $('[data-action="reset-corrupted"]')?.focus({ preventScroll: true });
        return;
      }
      if (document.body.classList.contains('menu-open')) {
        e.preventDefault();
        setMenu(false, { restoreFocus: true });
        return;
      }
      if (e.target.id === 'search' && e.target.value) {
        e.target.value = '';
        state.query = '';
        renderResults();
      } else if (state.country) {
        state.country = '';
        renderResults();
      }
      return;
    }
    trapTab(e);

    const typing = e.target.closest('input, textarea, select, [contenteditable="true"]');
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

    if (modalEl) {
      if ((e.key === 'e' || e.key === 'E') && activeDetailId) {
        e.preventDefault();
        openForm(activeDetailId);
      } else if (e.key === '?' && $('[data-shortcuts-modal]', modalEl)) {
        e.preventDefault();
        closeModal();
      }
      return;
    }

    if (document.body.classList.contains('menu-open')) return;

    if (e.key === '/') {
      const s = $('#search');
      if (s) { e.preventDefault(); s.focus(); s.select(); }
    } else if (e.key === 'n' || e.key === 'N') {
      if (corruptedRaw !== null) { toast('resolve corrupted storage first'); return; }
      e.preventDefault();
      openForm();
    } else if (e.key === '?') {
      e.preventDefault();
      openShortcutsModal();
    }
  });

  window.addEventListener('hashchange', () => {
    state.circle = parseHash();
    state.query = '';
    state.country = '';
    setMenu(false);
    renderPage({ animate: true });
    window.scrollTo({ top: 0 });
  });

  darkScheme.addEventListener('change', () => {
    if (themeChoice() === 'system') applyTheme(null);
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', (mq) => {
    if (mq.matches) setMenu(false);
  });

  // Keep in sync with other tabs.
  window.addEventListener('storage', (e) => {
    if (e.key === KEYS.people) {
      clearPendingUndo();
      state.people = loadPeople();
      updateStorageStatus();
      renderPage({ animate: false });
    }
    if (e.key === KEYS.lastExportAt || e.key === KEYS.lastModifiedAt) {
      updateBackupStatus();
    }
    if (e.key === KEYS.theme) applyTheme(null);
    if (e.key === KEYS.sound) {
      soundEnabled = store.get(KEYS.sound) !== 'off';
      syncSoundButtons();
    }
    if (e.key === KEYS.tzMode) {
      state.tzMode = store.get(KEYS.tzMode) === 'local' ? 'local' : 'their';
      syncTzModeButtons();
      renderPage({ animate: false });
      if (activeDetailId) openDetail(activeDetailId);
    }
  });

  /* ---------- Live 1-second countdown & midnight rollover ---------- */
  let lastDay = startOfToday().getTime();
  let tickTimer = null;

  function tickCountdowns() {
    if (document.hidden) return;
    const now = Date.now();
    const todayTs = startOfToday().getTime();
    const timers = $$('[data-countdown]');
    const rollover = todayTs !== lastDay || timers.some((el) => {
      const target = Number(el.dataset.countdown);
      return Number.isFinite(target) && now >= target;
    });
    if (rollover) {
      lastDay = todayTs;
      renderPage({ animate: false });
      if (activeDetailId) openDetail(activeDetailId);
      return;
    }
    for (const el of timers) {
      const target = Number(el.dataset.countdown);
      if (!Number.isFinite(target)) continue;
      const parts = splitMs(target - now);
      if (el.dataset.format === 'compact') {
        const txt = formatCompact(parts);
        if (el.textContent !== txt) el.textContent = txt;
      } else if (el.dataset.format === 'calm') {
        const txt = formatCalm(parts);
        if (el.textContent !== txt) el.textContent = txt;
      } else {
        for (const node of $$('[data-unit]', el)) {
          const u = node.dataset.unit;
          const val = u === 'd' ? String(parts.d) : pad2(parts[u]);
          if (node.textContent !== val) node.textContent = val;
        }
      }
    }
    for (const clock of $$('[data-live-clock]')) {
      const txt = timeIn(clock.dataset.liveClock);
      if (txt && clock.textContent !== txt) clock.textContent = txt;
    }
  }

  function scheduleNextTick() {
    clearTimeout(tickTimer);
    tickTimer = null;
    if (document.hidden) return;
    const delay = 1000 - (Date.now() % 1000);
    tickTimer = setTimeout(() => {
      tickCountdowns();
      scheduleNextTick();
    }, delay);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(tickTimer);
      tickTimer = null;
    } else {
      tickCountdowns();
      scheduleNextTick();
    }
  });

  /* ---------- Pixel-font fallback detection ---------- */
  if (document.fonts && document.fonts.load) {
    document.fonts.load('48px "Geist Pixel"')
      .then((faces) => {
        if (!faces.some((f) => f.status === 'loaded')) document.documentElement.classList.add('no-pixel');
      })
      .catch(() => document.documentElement.classList.add('no-pixel'));
  }

  /* ---------- Offline PWA Service Worker ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  /* ---------- Boot ---------- */
  soundEnabled = store.get(KEYS.sound) !== 'off';
  updateStorageStatus();
  syncThemeButtons();
  syncTzModeButtons();
  syncSoundButtons();
  renderPage({ animate: true });
  scheduleNextTick();
})();
