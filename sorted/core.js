// Pure logic: no DOM, no storage. Dates are 'YYYY-MM-DD' strings, money is integer cents.
(function (root) {
  'use strict';
  const DAY = 86400000;
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const pad = n => String(n).padStart(2, '0');

  // ---- dates ----
  const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toUTC = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const fromUTC = ms => new Date(ms).toISOString().slice(0, 10);
  const addDays = (iso, n) => fromUTC(toUTC(iso) + n * DAY);
  const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY);
  const weekday = iso => new Date(toUTC(iso)).getUTCDay();
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m is 1-12
  const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
    !isNaN(toUTC(s)) && fromUTC(toUTC(s)) === s;

  // anchor = the day of month originally chosen, so Jan 31 -> Feb 28 -> Mar 31.
  function nextDate(iso, freq, anchor) {
    let [y, m, d] = iso.split('-').map(Number);
    const a = anchor || d;
    if (freq === 'daily') return addDays(iso, 1);
    if (freq === 'weekly') return addDays(iso, 7);
    if (freq === 'biweekly') return addDays(iso, 14);
    if (freq === 'semimonthly') { // the 15th and the last day
      if (d < 15) return `${y}-${pad(m)}-15`;
      if (d < lastDay(y, m)) return `${y}-${pad(m)}-${pad(lastDay(y, m))}`;
      if (++m > 12) { m = 1; y++; }
      return `${y}-${pad(m)}-15`;
    }
    if (freq === 'monthly') { if (++m > 12) { m = 1; y++; } }
    else if (freq === 'yearly') y++;
    else return null;
    return `${y}-${pad(m)}-${pad(Math.min(a, lastDay(y, m)))}`;
  }
  // First occurrence strictly after `after`.
  function advancePast(iso, freq, anchor, after) {
    let d = nextDate(iso, freq, anchor);
    while (d && d <= after) d = nextDate(d, freq, anchor);
    return d;
  }

  // ---- quick add: "call mom tomorrow 3pm" ----
  function parseQuick(text, today, nowHM) {
    let s = ' ' + text.trim().replace(/\s+/g, ' ') + ' ';
    let date = '', time = '', repeat = '';
    const take = (re, fn) => {
      const m = s.match(re);
      if (!m) return false;
      if (fn(m) === false) return false;
      s = s.replace(m[0], ' ');
      return true;
    };
    const upcoming = i => addDays(today, (i - weekday(today) + 7) % 7);
    const dayRe = 'sunday|monday|tuesday|wednesday|thursday|friday|saturday';
    const shortRe = 'sun|mon|tues?|wed|thur?s?|fri|sat';
    const dayIdx = w => DAYS.findIndex(d => d.startsWith(w.toLowerCase().slice(0, 3)));

    take(new RegExp(` every (${dayRe}|${shortRe}) `, 'i'), m => { repeat = 'weekly'; date = upcoming(dayIdx(m[1])); }) ||
    take(/ (?:every (day|week|month|year)|(daily|weekly|monthly|yearly)) /i, m => {
      const w = (m[1] || m[2]).toLowerCase();
      repeat = { day: 'daily', week: 'weekly', month: 'monthly', year: 'yearly' }[w] || w;
    });

    const setTime = (h, min, ap) => {
      h = +h; min = +(min || 0);
      if (min > 59) return false;
      if (ap) {
        if (h < 1 || h > 12) return false;
        h = h % 12 + (ap.toLowerCase()[0] === 'p' ? 12 : 0);
      } else if (h > 23) return false;
      time = `${pad(h)}:${pad(min)}`;
    };
    take(/ (?:at )?(\d{1,2})(?::(\d\d))? ?(am|pm|a\.m\.|p\.m\.) /i, m => setTime(m[1], m[2], m[3])) ||
    take(/ (?:at )?(\d{1,2}):(\d\d) /i, m => setTime(m[1], m[2])) ||
    take(/ (?:at )?noon /i, () => { time = '12:00'; });

    if (!date) {
      const mon = '(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.?';
      const md = (mName, d) => {
        const mi = MONTHS.findIndex(x => x.startsWith(mName.toLowerCase().slice(0, 3))) + 1;
        const y = +today.slice(0, 4);
        for (let k = 0; k < 5; k++) { // skips years without Feb 29
          const c = `${y + k}-${pad(mi)}-${pad(d)}`;
          if (isDate(c) && c >= today) { date = c; return; }
        }
        return false;
      };
      take(/ (?:on )?(\d{4}-\d\d-\d\d) /, m => isDate(m[1]) ? void (date = m[1]) : false) ||
      take(/ (?:the )?day after tomorrow /i, () => { date = addDays(today, 2); }) ||
      take(/ (?:tomorrow|tmrw?) /i, () => { date = addDays(today, 1); }) ||
      take(/ today /i, () => { date = today; }) ||
      take(/ tonight /i, () => { date = today; time = time || '20:00'; }) ||
      take(/ in (\d{1,3}|a|an|one|two|three) (day|week|month)s? /i, m => {
        const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[1].toLowerCase()] || +m[1];
        const u = m[2].toLowerCase();
        if (u === 'month') { date = today; for (let i = 0; i < n; i++) date = nextDate(date, 'monthly', +today.slice(8)); }
        else date = addDays(today, n * (u === 'week' ? 7 : 1));
      }) ||
      take(/ next week /i, () => { date = addDays(today, 7); }) ||
      // "next friday" = the Friday of the following Monday-to-Sunday week
      take(new RegExp(` next (${dayRe}|${shortRe}) `, 'i'), m => {
        const mondayNext = addDays(today, 7 - (weekday(today) + 6) % 7);
        date = addDays(mondayNext, (dayIdx(m[1]) + 6) % 7);
      }) ||
      take(new RegExp(` (?:(?:on|by|this) )?(${dayRe}) `, 'i'), m => { date = upcoming(dayIdx(m[1])); }) ||
      take(new RegExp(` (?:on|by|this) (${shortRe}) `, 'i'), m => { date = upcoming(dayIdx(m[1])); }) ||
      take(new RegExp(` (?:(?:on|by) )?${mon} (\\d{1,2})(?:st|nd|rd|th)? `, 'i'), m => md(m[1], m[2])) ||
      take(new RegExp(` (?:(?:on|by) )?(\\d{1,2})(?:st|nd|rd|th)? ${mon} `, 'i'), m => md(m[2], m[1]));
    }
    if (!date && time) date = nowHM && time <= nowHM ? addDays(today, 1) : today;
    if (!date && repeat) date = today;
    const title = s.replace(/\s+/g, ' ').trim().replace(/ (?:on|at|by)$/i, '');
    return title ? { title, date, time, repeat } : { title: text.trim(), date: '', time: '', repeat: '' };
  }

  // ---- money ----
  function parseMoney(v) {
    let s = String(v).replace(/[^\d.,-]/g, '');
    if (/^-?\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
    s = s.replace(/,/g, '');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const c = Math.round(parseFloat(s) * 100);
    return Math.abs(c) <= 1e12 ? c : null;
  }
  // Every unpaid occurrence due before `end` (overdue ones included).
  function billsBefore(bills, end) {
    const out = [];
    for (const b of bills) {
      let d = b.due;
      for (let i = 0; d && d < end && i < 500; i++) {
        out.push({ bill: b, due: d });
        d = nextDate(d, b.freq, b.anchor);
      }
    }
    return out.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
  }
  function untilPayday(money, bills, today) {
    if (money.balance == null || !money.payday) return null;
    const due = billsBefore(bills, money.payday);
    const billTotal = due.reduce((t, x) => t + x.bill.amount, 0);
    const left = money.balance - billTotal;
    const days = Math.max(1, diffDays(today, money.payday));
    return { left, billTotal, count: due.length, days, perDay: Math.floor(left / days), passed: money.payday <= today };
  }
  const PER_YEAR = { weekly: 52, biweekly: 26, monthly: 12, yearly: 1, once: 0 };
  const yearly = b => b.amount * (PER_YEAR[b.freq] || 0);

  // ---- habits ----
  const scheduled = (h, iso) => h.days.includes(weekday(iso));
  const habitDone = (h, iso) => (h.log[iso] || 0) >= h.target;
  function streak(h, today) {
    let n = 0, d = today;
    if (!h.days.length) return 0;
    if (!habitDone(h, d)) d = addDays(d, -1); // today isn't missed until it's over
    for (let i = 0; i < 3660; i++, d = addDays(d, -1)) {
      if (!scheduled(h, d)) continue;
      if (!habitDone(h, d)) break;
      n++;
    }
    return n;
  }

  // ---- decisions ---- weights 1-3, ratings 1-5; result is 0-100
  function scoreDecision(dec) {
    const total = dec.criteria.reduce((t, c) => t + c.weight, 0);
    return dec.options.map(o => ({
      id: o.id, name: o.name,
      score: total ? Math.round(dec.criteria.reduce((t, c) => t + c.weight * ((o.ratings[c.id] || 3) - 1) / 4, 0) / total * 100) : 0
    })).sort((a, b) => b.score - a.score);
  }

  // ---- calendar file ----
  function toICS(events, stamp) {
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const enc = new TextEncoder();
    const fold = line => { // 75-byte limit, never splitting a character
      let out = '', n = 0;
      for (const ch of line) {
        const w = enc.encode(ch).length;
        if (n + w > 74) { out += '\r\n '; n = 1; }
        out += ch; n += w;
      }
      return out;
    };
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sorted//EN', 'CALSCALE:GREGORIAN'];
    for (const e of events) {
      const d = e.date.replace(/-/g, '');
      L.push('BEGIN:VEVENT', `UID:${esc(e.id)}@sorted.local`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(e.title)}`);
      if (e.time) L.push(`DTSTART:${d}T${e.time.replace(':', '')}00`, 'DURATION:PT30M');
      else L.push(`DTSTART;VALUE=DATE:${d}`);
      const day = e.anchor || +e.date.slice(8);
      const rule = {
        daily: 'FREQ=DAILY', weekly: 'FREQ=WEEKLY', biweekly: 'FREQ=WEEKLY;INTERVAL=2', yearly: 'FREQ=YEARLY',
        monthly: 'FREQ=MONTHLY' + (day > 28 ? `;BYMONTHDAY=${Array.from({ length: day - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : '')
      }[e.repeat];
      if (rule) L.push(`RRULE:${rule}`);
      // all-day items alert at 9am, timed ones 15 minutes before
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${e.time ? '-PT15M' : 'PT9H'}`, 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  // ---- stored data ---- also the gate for imported backups: keep only well-formed records
  const empty = () => ({
    v: 1, tasks: [], bills: [], spends: [], habits: [], days: {}, decisions: [], guides: {},
    money: { balance: null, payday: '', payFreq: 'biweekly', payAmount: 0, payAnchor: 0, currency: 'USD' }
  });
  function normalize(raw) {
    const s = empty();
    if (!raw || typeof raw !== 'object') return s;
    const seen = new Set();
    const id = x => {
      let v = typeof x === 'string' && /^[\w-]{1,40}$/.test(x) && !seen.has(x) ? x : uid();
      seen.add(v); return v;
    };
    const str = (x, n = 300) => typeof x === 'string' ? x.slice(0, n) : '';
    const date = x => isDate(x) ? x : '';
    const int = (x, d = 0) => Number.isSafeInteger(x) ? x : d;
    const list = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [];
    const oneOf = (x, a, d) => a.includes(x) ? x : d;
    const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    const clamp = (x, a, b, d) => typeof x === 'number' && x >= a && x <= b ? x : d;

    s.tasks = list(raw.tasks).filter(t => str(t.title)).map(t => ({
      id: id(t.id), title: str(t.title), date: date(t.date), time: /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time) ? t.time : '',
      repeat: date(t.date) ? oneOf(t.repeat, ['daily', 'weekly', 'monthly', 'yearly'], '') : '', anchor: clamp(t.anchor, 1, 31, 0), done: date(t.done)
    }));
    s.bills = list(raw.bills).filter(b => str(b.name) && isDate(b.due)).map(b => ({
      id: id(b.id), name: str(b.name), amount: Math.abs(int(b.amount)), due: b.due,
      freq: oneOf(b.freq, Object.keys(PER_YEAR), 'monthly'), anchor: clamp(b.anchor, 1, 31, +b.due.slice(8)), sub: !!b.sub
    }));
    s.spends = list(raw.spends).filter(x => isDate(x.date)).map(x => ({
      id: id(x.id), date: x.date, amount: int(x.amount), cat: str(x.cat, 40) || 'Other', note: str(x.note)
    }));
    s.habits = list(raw.habits).filter(h => str(h.name)).map(h => ({
      id: id(h.id), name: str(h.name), target: clamp(Math.floor(h.target), 1, 20, 1),
      days: Array.isArray(h.days) ? [0, 1, 2, 3, 4, 5, 6].filter(d => h.days.includes(d)) : [0, 1, 2, 3, 4, 5, 6],
      log: Object.fromEntries(Object.entries(obj(h.log)).filter(([k, v]) => isDate(k) && Number.isInteger(v) && v > 0))
    }));
    for (const [k, v] of Object.entries(obj(raw.days))) {
      if (isDate(k) && v) s.days[k] = { sleep: clamp(v.sleep, 0, 24, null), mood: clamp(Math.round(v.mood), 1, 5, null), note: str(v.note, 2000) };
    }
    s.decisions = list(raw.decisions).filter(d => str(d.title)).map(d => {
      const crit = list(d.criteria).map(c => ({ old: c.id, id: id(c.id), name: str(c.name), weight: oneOf(c.weight, [1, 2, 3], 2) }));
      return {
        id: id(d.id), title: str(d.title), criteria: crit.map(({ id, name, weight }) => ({ id, name, weight })),
        options: list(d.options).map(o => ({
          id: id(o.id), name: str(o.name),
          ratings: Object.fromEntries(crit.map(c => [c.id, oneOf(obj(o.ratings)[c.old], [1, 2, 3, 4, 5], 3)]))
        }))
      };
    });
    for (const [k, v] of Object.entries(obj(raw.guides))) {
      if (/^[\w-]+$/.test(k) && Array.isArray(v)) s.guides[k] = v.filter(Number.isInteger);
    }
    const m = obj(raw.money);
    s.money = {
      balance: Number.isSafeInteger(m.balance) ? m.balance : null, payday: date(m.payday),
      payFreq: oneOf(m.payFreq, ['weekly', 'biweekly', 'semimonthly', 'monthly'], 'biweekly'),
      payAmount: Math.abs(int(m.payAmount)), payAnchor: clamp(m.payAnchor, 1, 31, 0),
      currency: /^[A-Z]{3}$/.test(m.currency) ? m.currency : 'USD'
    };
    return s;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

  const api = { toISO, addDays, diffDays, weekday, isDate, nextDate, advancePast, parseQuick, parseMoney, billsBefore, untilPayday, yearly, scheduled, habitDone, streak, scoreDecision, toICS, empty, normalize, uid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(this);
