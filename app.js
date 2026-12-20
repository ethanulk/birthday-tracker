/* ==========================================================================
   birthdays — v1.0.0
   Local-first birthday tracker. Vanilla JS, data persisted in localStorage.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- Constants ---------- */
  const VERSION = '1.0.0';
  const KEYS = {
    people: 'bt:people:v1',
    theme: 'bt:theme',
    view: 'bt:view',
    sort: 'bt:sort',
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

  const TZ_ABBR = {
    UTC: 0, GMT: 0, Z: 0, WET: 0, BST: 1, CET: 1, CEST: 2, EET: 2, EEST: 3, MSK: 3,
    IST: 5.5, PKT: 5, WIB: 7, ICT: 7, PHT: 8, PHST: 8, PST8: 8, SGT: 8, HKT: 8, CST8: 8,
    AWST: 8, JST: 9, KST: 9, ACST: 9.5, AEST: 10, AEDT: 11, NZST: 12, NZDT: 13,
    HST: -10, AKST: -9, AKDT: -8, PST: -8, PDT: -7, MST: -7, MDT: -6, CST: -6, CDT: -5,
    EST: -5, EDT: -4, AST: -4, ADT: -3, NST: -3.5, BRT: -3, ART: -3,
  };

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
  const personCountry = (p) => (p.circle === 'online' ? p.onlineMeta.country : '');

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

  const store = {
    get(key, fallback = null) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); return true; } catch { return false; }
    },
  };

  /* ---------- Dates ---------- */
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  // year null → leap year so Feb 29 is allowed when the birth year is unknown
  const daysInMonth = (m, y) => new Date(y ?? 2000, m, 0).getDate();

  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function occurrenceIn(p, year) {
    let day = p.birthDay;
    if (p.birthMonth === 2 && day === 29 && !isLeap(year)) day = 28; // leaplings celebrate on the 28th
    return new Date(year, p.birthMonth - 1, day);
  }

  function nextBirthday(p, today = startOfToday()) {
    let year = today.getFullYear();
    let date = occurrenceIn(p, year);
    if (date < today) { year += 1; date = occurrenceIn(p, year); }
    const days = Math.round((date - today) / 86400000);
    const turning = p.birthYear ? year - p.birthYear : null;
    return { date, days, year, turning };
  }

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

  function daysSinceLastBirthday(p, today = startOfToday()) {
    let year = today.getFullYear();
    let last = occurrenceIn(p, year);
    if (last > today) last = occurrenceIn(p, year - 1);
    if (p.birthYear && last.getFullYear() < p.birthYear) return null;
    const days = Math.round((today - last) / 86400000);
    if (days <= 0) return null;
    if (p.birthYear && last.getFullYear() === p.birthYear) {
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
  const endOfToday = () => { const d = startOfToday(); d.setDate(d.getDate() + 1); return d; };
  // Counts down to the birthday's local midnight; on the day itself, to the end of the day.
  const countdownTarget = (n) => (n.days === 0 ? endOfToday() : n.date).getTime();

  function compactTimer(target, label) {
    return `<span class="timer" role="timer" aria-live="off" aria-label="${esc(label)}" data-countdown="${target}" data-format="compact">${formatCompact(splitMs(target - Date.now()))}</span>`;
  }

  function blockTimer(target, label) {
    const p = splitMs(target - Date.now());
    const cell = (unit, text) => `<div class="cd-cell"><span class="cd-num" data-unit="${unit}">${unit === 'd' ? p.d : pad2(p[unit])}</span><span class="micro">${text}</span></div>`;
    return `<div class="countdown" role="timer" aria-live="off" aria-label="${esc(label)}" data-countdown="${target}">${cell('d', 'days')}${cell('h', 'hrs')}${cell('m', 'min')}${cell('s', 'sec')}</div>`;
  }

  /* ---------- Timezones (best effort: UTC±H[:MM], abbreviations, IANA) ---------- */
  function timeIn(tz) {
    const raw = String(tz || '').trim();
    if (!raw) return null;
    const fmt = { hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false };

    // IANA, e.g. "Asia/Manila"
    if (raw.includes('/')) {
      try { return new Intl.DateTimeFormat('en-GB', { ...fmt, timeZone: raw }).format(new Date()).toLowerCase(); }
      catch { /* fall through */ }
    }

    const s = raw.toUpperCase().replace('−', '-');
    let offset = null;
    const m = s.match(/^(?:UTC|GMT)?\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/);
    if (m) {
      offset = (m[1] === '-' ? -1 : 1) * (Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0));
    } else if (Object.prototype.hasOwnProperty.call(TZ_ABBR, s)) {
      offset = TZ_ABBR[s];
    }
    if (offset === null || Math.abs(offset) > 14) return null;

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

  function normalizePerson(r) {
    if (!r || typeof r !== 'object') return null;
    const name = String(r.name ?? '').trim().slice(0, 80);
    const circle = CIRCLES[r.circle] ? r.circle : null;
    const birthMonth = parseInt(r.birthMonth, 10);
    const birthDay = parseInt(r.birthDay, 10);
    const today = startOfToday();
    const thisYear = today.getFullYear();
    const hasYear = !(r.birthYear === null || r.birthYear === undefined || r.birthYear === '');
    const birthYear = hasYear ? Number(r.birthYear) : null;

    if (!name || !circle) return null;
    if (hasYear && (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > thisYear)) return null;
    if (!(birthMonth >= 1 && birthMonth <= 12)) return null;
    if (!(birthDay >= 1 && birthDay <= daysInMonth(birthMonth, birthYear))) return null;
    if (birthYear !== null && new Date(birthYear, birthMonth - 1, birthDay) > today) return null;

    const likes = parseLikes(r.likes);
    const om = (r.onlineMeta && typeof r.onlineMeta === 'object') ? r.onlineMeta : {};
    const country = String(om.country ?? '').trim().toUpperCase();

    return {
      id: typeof r.id === 'string' && r.id ? r.id : uid(),
      name,
      circle,
      birthMonth,
      birthDay,
      birthYear,
      description: String(r.description ?? '').trim().slice(0, 600),
      likes,
      favoriteFood: String(r.favoriteFood ?? '').trim().slice(0, 80),
      onlineMeta: {
        username: String(om.username ?? '').trim().replace(/^@/, '').slice(0, 60),
        platform: String(om.platform ?? '').trim().slice(0, 40),
        timezone: String(om.timezone ?? '').trim().slice(0, 40),
        country: COUNTRY_SET.has(country) ? country : '',
      },
    };
  }

  function loadPeople() {
    try {
      const parsed = JSON.parse(store.get(KEYS.people, '[]'));
      return Array.isArray(parsed) ? parsed.map(normalizePerson).filter(Boolean) : [];
    } catch {
      return [];
    }
  }

  function savePeople() {
    const ok = store.set(KEYS.people, JSON.stringify(state.people));
    const status = $('#storageStatus');
    if (status) status.textContent = ok ? 'saved locally' : 'storage unavailable';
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
        p.onlineMeta.country, countryName(p.onlineMeta.country)]
      : [];
    const hay = [
      p.name, p.description, p.favoriteFood, ...p.likes, ...onlineBits,
      CIRCLES[p.circle].label, MONTHS[p.birthMonth - 1], MON[p.birthMonth - 1],
      zodiacSign(p.birthMonth, p.birthDay),
    ].join(' ').toLowerCase();
    return q.split(/\s+/).every((t) => hay.includes(t));
  }

  const initials = (name) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const chars = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2);
    return chars.toLowerCase();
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
    return [
      om.username ? `@${om.username}` : null,
      om.country ? countryName(om.country) : null,
      om.platform || null,
      om.timezone || null,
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
    const today = startOfToday();
    const list = scoped()
      .map((p) => ({ p, n: nextBirthday(p, today) }))
      .sort((a, b) => a.n.days - b.n.days || a.p.name.localeCompare(b.p.name));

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
        const nextWhen = next.n.days === 0
          ? `today · ${compactTimer(countdownTarget(next.n), `time left in ${next.p.name}'s birthday`)} left`
          : `in ${compactTimer(countdownTarget(next.n), `countdown to ${next.p.name}'s birthday`)}`;
        lede = `${esc(scope)} next up: <strong>${esc(next.p.name)}</strong>${nextFlag} — ${nextWhen}.`;
      } else {
        lede = `${esc(scope)} nobody here yet.`;
      }
    }

    let html = `
      <header class="page-head"${reveal()}>
        <div class="halftone halftone-corner" aria-hidden="true"></div>
        <div class="page-head-top">
          <p class="micro">${esc(dateLabel)}</p>
          ${state.people.length ? `<button class="link-btn" type="button" data-action="add">+ add person <span class="arr" aria-hidden="true">↗</span></button>` : ''}
        </div>
        <h1 class="page-title">${esc(title)}</h1>
        <p class="lede">${lede}</p>
      </header>`;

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
              return `
              <article class="feature">
                <div class="feature-body">
                  <span class="tag${idx === 0 ? ' tag--invert' : ''}">happy birthday</span>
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
                  <span class="feature-day">${pad2(today.getDate())}</span>
                  <span class="micro">${MON[today.getMonth()]}</span>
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
                const footTag = state.circle === 'all'
                  ? circleTag(p)
                  : (cc
                    ? `<span class="tag">${flagHtml(cc)} ${esc(countryName(cc))}</span>`
                    : (p.circle === 'online' && p.onlineMeta.platform
                      ? `<span class="tag">${esc(p.onlineMeta.platform)}</span>`
                      : (p.likes[0] ? `<span class="tag">${esc(p.likes[0])}</span>` : '')));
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
                  <div class="card-timer">
                    ${idx === 0 ? '<span class="pulse" aria-hidden="true"></span>' : ''}
                    ${compactTimer(countdownTarget(n), `countdown to ${p.name}'s birthday`)}
                  </div>
                  ${footTag ? `<div class="card-foot">${footTag}</div>` : ''}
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
          <span class="micro" id="resultCount" aria-live="polite"></span>
        </div>
        <div id="countryStrip"></div>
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
    const today = startOfToday();
    const list = scopePeople
      .filter((p) => (!state.country || personCountry(p) === state.country) && matchesQuery(p, q))
      .map((p) => ({ p, n: nextBirthday(p, today) }));

    const count = $('#resultCount');
    if (count) count.textContent = plural(list.length, 'person', 'people');

    if (state.view === 'calendar') {
      box.innerHTML = renderCalendar(list, today, q || state.country);
      return;
    }

    if (!list.length) {
      box.innerHTML = noResults(q);
      return;
    }

    if (state.sort === 'name') list.sort((a, b) => a.p.name.localeCompare(b.p.name));
    else list.sort((a, b) => a.n.days - b.n.days || a.p.name.localeCompare(b.p.name));

    const showCircle = state.circle === 'all';
    box.innerHTML = `<ul class="list">${list.map(({ p, n }) => {
      const turn = turningLabel(n);
      const online = onlineInline(p);
      const metaBits = [
        showCircle ? CIRCLES[p.circle].title : null,
        turn,
        online || null,
      ].filter(Boolean);
      const hasFoot = p.likes.length > 0 || Boolean(p.favoriteFood);
      const countHtml = n.days <= 7
        ? `· ${n.days === 0 ? 'today · ' : ''}${compactTimer(countdownTarget(n), `countdown to ${p.name}'s birthday`)}`
        : `· ${countdownLong(n.days)}`;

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
    if (!list.length && q) return noResults(typeof q === 'string' ? q : '');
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
            ${isCurrent
              ? `<span class="micro month-now"><span class="pulse" aria-hidden="true"></span>now</span>`
              : `<span class="micro">${people.length || ''}</span>`}
          </header>
          ${people.length ? `<ul class="month-list">${people.map(({ p }) => `
            <li>
              <button class="month-item" type="button" data-open="${esc(p.id)}">
                <span class="d">${pad2(p.birthDay)}</span>
                <span class="n">${esc(p.name)}${flagHtml(personCountry(p), 'name-flag')}</span>
                ${showCircle ? `<span class="c">${CIRCLES[p.circle].short}</span>` : '<span></span>'}
              </button>
            </li>`).join('')}</ul>` : '<p class="micro">— none</p>'}
        </article>`;
    }).join('')}</div>`;
  }

  function noResults(q) {
    if (q) return `<p class="no-results">no matches for “${esc(q)}”. try a name, country, like, or platform.</p>`;
    if (state.country) return `<p class="no-results">no matches in ${esc(countryName(state.country))}.</p>`;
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
  let formDirty = false;
  let discardArmed = false;
  let overlayDown = false;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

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
    if (!modalEl || e.key !== 'Tab') return;
    const items = $$(FOCUSABLE, $('.panel', modalEl)).filter((n) => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Detail view ---------- */
  function openDetail(id) {
    const p = byId(id);
    if (!p) return;
    activeDetailId = p.id;
    const today = startOfToday();
    const n = nextBirthday(p, today);
    const zodiac = zodiacSign(p.birthMonth, p.birthDay);
    const milestone = milestoneCallout(p, n);
    const meta = [
      `${MON[p.birthMonth - 1]} ${p.birthDay}${p.birthYear ? `, ${p.birthYear}` : ''}`,
      milestone ? null : turningLabel(n),
      countdownLong(n.days),
    ].filter(Boolean).join(' · ');

    const subMeta = [
      bornWeekdayLabel(p),
      daysSinceLastBirthday(p, today),
    ].filter(Boolean).join(' · ');

    const facts = [];
    if (p.likes.length) {
      facts.push(['likes', `<div class="tags">${p.likes.map((l) => `<span class="tag">${esc(l)}</span>`).join('')}</div>`]);
    }
    if (p.favoriteFood) facts.push(['favorite food', esc(p.favoriteFood)]);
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
      if (om.timezone) {
        const t = timeIn(om.timezone);
        facts.push(['timezone', `${esc(om.timezone)}${t ? `<span class="micro sub">their time · ${esc(t)}</span>` : ''}`, true]);
      }
    }

    const timerCaption = n.days === 0
      ? 'left in birthday today'
      : `until ${MON[n.date.getMonth()]} ${pad2(n.date.getDate())} · 00:00`;

    openModal(`
      <div class="panel-head">
        <span class="micro">${esc(CIRCLES[p.circle].label)}</span>
        <button class="icon-btn" type="button" data-action="close" aria-label="close">esc</button>
      </div>
      <h2 class="panel-title" id="modalTitle">${esc(p.name)}${flagHtml(personCountry(p), 'name-flag')}</h2>
      <p class="micro panel-meta">${esc(meta)}</p>
      <div class="tags panel-badges">
        ${zodiac ? `<span class="tag">${esc(zodiac)}</span>` : ''}
        ${milestone ? `<span class="tag tag--milestone">${esc(milestone)}</span>` : ''}
      </div>
      ${subMeta ? `<p class="panel-submeta">${esc(subMeta)}</p>` : ''}
      ${blockTimer(countdownTarget(n), `live countdown for ${p.name}`)}
      <p class="micro cd-caption">${esc(timerCaption)}</p>
      ${p.description ? `<p class="serif">${esc(p.description)}</p>` : ''}
      ${facts.length ? `<dl class="facts">${facts.map(([k, v, mono]) => `
        <div class="fact"><dt class="micro">${esc(k)}</dt><dd${mono ? ' class="mono"' : ''}>${v}</dd></div>`).join('')}</dl>` : ''}
      <div class="panel-actions">
        <button class="link-btn" type="button" data-action="delete" data-id="${esc(p.id)}">delete</button>
        <div class="right">
          <button class="btn btn-primary" type="button" data-action="edit" data-id="${esc(p.id)}">edit</button>
        </div>
      </div>`, { focus: '[data-action="edit"]' });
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

  /* ---------- Add / edit form ---------- */
  function openForm(id = null) {
    activeDetailId = null;
    activeCountryClose = null;
    const existing = id ? byId(id) : null;
    const p = existing || {
      name: '', circle: state.circle !== 'all' ? state.circle : 'friends',
      birthMonth: '', birthDay: '', birthYear: null, description: '', likes: [],
      favoriteFood: '', onlineMeta: { username: '', platform: '', timezone: '', country: '' },
    };
    const initCountry = p.onlineMeta.country || '';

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
            <div>
              <label class="visually-hidden" for="f-day">day</label>
              <input class="input" id="f-day" name="birthDay" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" placeholder="day" value="${esc(p.birthDay)}">
            </div>
            <div>
              <label class="visually-hidden" for="f-year">year (optional)</label>
              <input class="input" id="f-year" name="birthYear" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="year?" value="${esc(p.birthYear ?? '')}">
            </div>
          </div>
          <span class="hint">year is optional — used only to show age.</span>
        </fieldset>

        <div class="field">
          <label class="micro field-label" for="f-desc">description <span class="opt">· optional</span></label>
          <textarea class="input" id="f-desc" name="description" maxlength="600" placeholder="short bio, vibe, how you met…">${esc(p.description)}</textarea>
        </div>

        <div class="field">
          <label class="micro field-label" for="f-likes">likes <span class="opt">· comma-separated</span></label>
          <input class="input" id="f-likes" name="likes" autocomplete="off" value="${esc(p.likes.join(', '))}" placeholder="coffee, cats, lofi">
          <div class="tags likes-preview" id="likesPreview" aria-hidden="true"></div>
        </div>

        <div class="field">
          <label class="micro field-label" for="f-food">favorite food <span class="opt">· optional</span></label>
          <input class="input" id="f-food" name="favoriteFood" maxlength="80" autocomplete="off" value="${esc(p.favoriteFood)}" placeholder="ramen">
        </div>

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
              <input class="input" id="f-tz" name="timezone" list="tzList" maxlength="40" autocomplete="off" value="${esc(p.onlineMeta.timezone)}" placeholder="UTC+8">
            </div>
          </div>
          <datalist id="platformList">${PLATFORMS.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
          <datalist id="tzList">${['UTC-8', 'UTC-5', 'UTC+0', 'UTC+1', 'UTC+2', 'UTC+5:30', 'UTC+7', 'UTC+8', 'UTC+9', 'UTC+10', 'EST', 'PST', 'CET', 'JST']
            .map((x) => `<option value="${x}">`).join('')}</datalist>
        </fieldset>

        <p class="form-error" id="formError" role="alert"></p>

        <div class="panel-actions" style="margin-top:.25rem">
          <button class="link-btn" type="button" data-action="${existing ? 'open' : 'close'}"${existing ? ` data-id="${esc(existing.id)}"` : ''}>cancel</button>
          <div class="right">
            <button class="btn btn-primary" type="submit">${existing ? 'save changes' : 'add person'}</button>
          </div>
        </div>
      </form>`, { formMode: true });

    const form = $('#personForm', panel);
    const day = $('#f-day', form);
    const year = $('#f-year', form);
    const likesInput = $('#f-likes', form);
    const likesPreview = $('#likesPreview', form);

    const sanitizeDigits = (el) => {
      const clean = el.value.replace(/\D+/g, '');
      if (el.value !== clean) el.value = clean;
    };
    const syncLikesPreview = () => {
      likesPreview.innerHTML = parseLikes(likesInput.value)
        .map((l) => `<span class="tag">${esc(l)}</span>`).join('');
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

    day.addEventListener('input', () => sanitizeDigits(day));
    year.addEventListener('input', () => sanitizeDigits(year));
    likesInput.addEventListener('input', syncLikesPreview);
    syncLikesPreview();
    initCountryPicker(form, markDirty);

    form.addEventListener('change', (e) => {
      markDirty();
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

    let matches = COUNTRIES;
    let activeIdx = -1;

    const selectCountry = (code) => {
      const valid = COUNTRY_SET.has(code) ? code : '';
      const changed = hidden.value !== valid;
      hidden.value = valid;
      lead.innerHTML = valid ? flagHtml(valid) : '—';
      input.value = valid ? countryName(valid) : '';
      clearBtn.hidden = !valid;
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
    if (!d || d < 1 || d > dim) {
      return fail('birthDay', `${MONTHS[m - 1]} has ${dim} days${y ? ` in ${y}` : ''}.`);
    }
    if (y && new Date(y, m - 1, d) > today) return fail('birthDay', 'that date is in the future.');

    const person = normalizePerson({
      id: existing ? existing.id : uid(),
      name, circle,
      birthMonth: m, birthDay: d, birthYear: y,
      description: get('description'),
      likes: get('likes'),
      favoriteFood: get('favoriteFood'),
      onlineMeta: circle === 'online'
        ? { username: get('username'), platform: get('platform'), timezone: get('timezone'), country: get('country') }
        : {},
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
    const payload = {
      app: 'birthday-tracker',
      version: VERSION,
      exportedAt: new Date().toISOString(),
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
    toast(`exported ${plural(state.people.length, 'person', 'people')}`);
  }

  function importFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const raw = Array.isArray(data) ? data : (data && Array.isArray(data.people) ? data.people : null);
        if (!raw) throw new Error('shape');
        const incoming = raw.map(normalizePerson).filter(Boolean);
        const map = new Map(state.people.map((p) => [p.id, p]));
        incoming.forEach((p) => map.set(p.id, p));
        state.people = Array.from(map.values());
        savePeople();
        renderPage({ animate: true });
        const skipped = raw.length - incoming.length;
        toast(`imported ${incoming.length}${skipped ? ` · skipped ${skipped}` : ''}`);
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
        onlineMeta: { username: 'pixelmoth', platform: 'Discord', timezone: 'UTC+9', country: 'JP' } },
      { name: 'Lena', circle: 'online', ...rel(-20), birthYear: null,
        description: 'Builds absurd redstone machines and explains them with infinite patience.',
        likes: ['minecraft', 'synthwave'], favoriteFood: 'Pierogi',
        onlineMeta: { username: 'lenacraft', platform: 'Minecraft', timezone: 'CET', country: 'PL' } },
      { name: 'Oskar', circle: 'online', birthMonth: 7, birthDay: 14, birthYear: 1998,
        description: 'Co-op partner for every survival game released since 2019. Always the one carrying the map.',
        likes: ['survival games', 'metal', 'hiking'], favoriteFood: 'Poutine',
        onlineMeta: { username: 'oskr', platform: 'Steam', timezone: 'EST', country: 'CA' } },
    ].map(normalizePerson).filter(Boolean);
  }

  /* ---------- Theme ---------- */
  const themeChoice = () => {
    const v = store.get(KEYS.theme, 'system');
    return ['light', 'dark', 'system'].includes(v) ? v : 'system';
  };
  const resolveDark = (choice) => choice === 'dark' || (choice === 'system' && darkScheme.matches);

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
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    const b = menuBtn();
    if (b) {
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'close' : 'menu';
    }
  }

  /* ---------- Clipboard ---------- */
  function copyText(text) {
    const done = (ok) => toast(ok ? `copied ${text}` : 'could not copy');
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

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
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

    const themeBtn = t.closest('[data-theme]');
    if (themeBtn) {
      store.set(KEYS.theme, themeBtn.dataset.theme);
      applyTheme(originFrom(e, themeBtn));
      return;
    }

    const viewBtn = t.closest('[data-view]');
    if (viewBtn) {
      state.view = viewBtn.dataset.view;
      store.set(KEYS.view, state.view);
      setMenu(false);
      renderPage({ animate: true });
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

    const navLink = t.closest('#circleNav a');
    if (navLink) { setMenu(false); return; }

    const action = t.closest('[data-action]');
    if (!action) return;
    const id = action.dataset.id;

    switch (action.dataset.action) {
      case 'add': setMenu(false); openForm(); break;
      case 'edit': openForm(id); break;
      case 'open': requestCloseModal(() => openDetail(id)); break;
      case 'delete': confirmDelete(id); break;
      case 'confirm-delete': {
        const p = byId(id);
        removePerson(id);
        closeModal();
        renderPage({ animate: false });
        if (p) toast(`${p.name} removed`);
        break;
      }
      case 'close': requestCloseModal(); break;
      case 'menu': setMenu(!document.body.classList.contains('menu-open')); break;
      case 'export': setMenu(false); exportData(); break;
      case 'import': setMenu(false); $('#importFile').click(); break;
      case 'sample':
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
      if (document.body.classList.contains('menu-open')) { setMenu(false); menuBtn()?.focus(); return; }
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
      }
      return;
    }

    if (e.key === '/') {
      const s = $('#search');
      if (s) { e.preventDefault(); s.focus(); s.select(); }
    } else if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      openForm();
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
    if (e.key === KEYS.people) { state.people = loadPeople(); renderPage({ animate: false }); }
    if (e.key === KEYS.theme) applyTheme(null);
  });

  /* ---------- Live 1-second countdown & midnight rollover ---------- */
  let lastDay = startOfToday().getTime();

  function tickCountdowns() {
    if (document.hidden) return;
    const todayTs = startOfToday().getTime();
    if (todayTs !== lastDay) {
      lastDay = todayTs;
      renderPage({ animate: false });
      if (activeDetailId) openDetail(activeDetailId);
      return;
    }
    const now = Date.now();
    for (const el of $$('[data-countdown]')) {
      const target = Number(el.dataset.countdown);
      if (!Number.isFinite(target)) continue;
      const parts = splitMs(target - now);
      if (el.dataset.format === 'compact') {
        const txt = formatCompact(parts);
        if (el.textContent !== txt) el.textContent = txt;
      } else {
        for (const node of $$('[data-unit]', el)) {
          const u = node.dataset.unit;
          const val = u === 'd' ? String(parts.d) : pad2(parts[u]);
          if (node.textContent !== val) node.textContent = val;
        }
      }
    }
  }

  setInterval(tickCountdowns, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tickCountdowns();
  });

  /* ---------- Pixel-font fallback detection ---------- */
  if (document.fonts && document.fonts.load) {
    document.fonts.load('48px "Geist Pixel"')
      .then((faces) => {
        if (!faces.some((f) => f.status === 'loaded')) document.documentElement.classList.add('no-pixel');
      })
      .catch(() => document.documentElement.classList.add('no-pixel'));
  }

  /* ---------- Boot ---------- */
  syncThemeButtons();
  renderPage({ animate: true });
})();
