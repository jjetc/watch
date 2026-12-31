(function () {
  'use strict';
  const C = window.Core, KEY = 'sorted.v1';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const today = () => C.toISO(new Date());
  const nowHM = () => new Date().toTimeString().slice(0, 5);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
  const CATS = ['Groceries', 'Eating out', 'Transport', 'Home', 'Health', 'Fun', 'Shopping', 'Other'];
  const FREQ = [['monthly', 'Every month'], ['weekly', 'Every week'], ['biweekly', 'Every 2 weeks'], ['yearly', 'Every year'], ['once', 'One time']];
  const REPEAT = [['', 'Never'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']];
  const PAY = [['weekly', 'Every week'], ['biweekly', 'Every 2 weeks'], ['semimonthly', '15th and last day'], ['monthly', 'Every month']];
  const label = (list, v) => (list.find(x => x[0] === v) || ['', ''])[1];

  // ---------- storage ----------
  let S = load(), undoTo = null, toastTimer;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); return C.normalize(JSON.parse(raw)); }
    catch (e) {
      try { if (raw) localStorage.setItem(KEY + '.damaged', raw); } catch (_) { /* nothing else to try */ }
      return C.empty();
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch (e) { toast('This browser won\'t let Sorted save. Private mode or full storage can cause this.'); return false; }
  }
  // Every change goes through here. Passing a message offers Undo.
  function change(fn, msg) {
    const before = JSON.stringify(S);
    fn(); render();
    if (!save()) return;
    if (msg) { undoTo = before; toast(msg, true); } else { undoTo = null; toast(''); }
  }
  function toast(msg, undo) {
    clearTimeout(toastTimer);
    $('#toast').innerHTML = msg ? `<span>${esc(msg)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}` : '';
    if (msg) toastTimer = setTimeout(() => { $('#toast').innerHTML = ''; undoTo = null; }, 8000);
  }

  // ---------- formatting ----------
  const cash = c => {
    try { return (c / 100).toLocaleString(undefined, { style: 'currency', currency: S.money.currency, minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }); }
    catch (e) { return (c / 100).toFixed(2); }
  };
  const plain = c => c == null || c === '' ? '' : (c / 100).toFixed(2).replace(/\.00$/, '');
  const fmt = (iso, o) => new Date(iso + 'T12:00').toLocaleDateString(undefined, o);
  function when(iso) {
    const n = C.diffDays(today(), iso);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    if (n > 1 && n < 7) return fmt(iso, { weekday: 'long' });
    return fmt(iso, { month: 'short', day: 'numeric', ...(iso.slice(0, 4) !== today().slice(0, 4) && Math.abs(n) > 60 ? { year: 'numeric' } : {}) });
  }
  const clock = t => new Date('2000-01-01T' + t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const taskWhen = t => [t.date && when(t.date), t.time && clock(t.time), t.repeat && label(REPEAT, t.repeat).toLowerCase()].filter(Boolean).join(', ');

  // ---------- shared pieces ----------
  const head = (title, sub, right = '') => `<div class="head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}</div>`;
  const card = (title, inner, right = '') => `<section class="card"><header><h2>${title}</h2>${right}</header>${inner}</section>`;
  const btn = (act, text, cls = '', attrs = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${attrs}>${text}</button>`;
  const opts = (list, v) => list.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('');
  const byWhen = (a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.time || '99').localeCompare(b.time || '99');

  const quickAdd = () => `<section class="card"><form class="quick" data-form="quick">
    <input id="quick" name="t" aria-label="Add a task" placeholder="Call the dentist tomorrow 3pm" autocomplete="off" maxlength="300" enterkeyhint="done">
    <button class="btn main">Add</button></form><p class="quick-hint" id="quick-hint" aria-live="polite"></p></section>`;
  const taskRow = t => {
    const late = !t.done && t.date && t.date < today();
    return `<li class="row ${t.done ? 'done' : ''}"><button class="tick" data-act="task-tick" data-id="${t.id}" aria-pressed="${!!t.done}" aria-label="Done: ${esc(t.title)}"><i>${t.done ? '✓' : ''}</i></button>
      <button class="grow" data-act="task-edit" data-id="${t.id}">${esc(t.title)}${taskWhen(t) ? `<small class="${late ? 'bad' : ''}">${late ? 'Overdue: ' : ''}${taskWhen(t)}</small>` : ''}</button></li>`;
  };
  const billRow = b => `<li class="row"><button class="grow" data-act="bill-edit" data-id="${b.id}">${esc(b.name)}<small class="${b.due < today() ? 'bad' : ''}">${b.due < today() ? 'Overdue: ' : 'Due '}${b.due < today() ? when(b.due) : when(b.due).replace(/^(Today|Tomorrow)$/, x => x.toLowerCase())}</small></button>
    <span class="num">${cash(b.amount)}</span>${btn('bill-paid', 'Paid', 'small', `data-id="${b.id}" aria-label="Mark ${esc(b.name)} paid"`)}</li>`;
  const habitTick = (h, d) => {
    const n = h.log[d] || 0, ok = C.habitDone(h, d);
    return `<button class="tick" data-act="habit" data-id="${h.id}" data-v="${d}" aria-pressed="${ok}" aria-label="${esc(h.name)}, ${n} of ${h.target} done"><i>${ok ? '✓' : h.target > 1 ? n : ''}</i></button>`;
  };
  const list = (items, empty) => items.length ? `<ul>${items.join('')}</ul>` : `<p class="soft">${empty}</p>`;

  // ---------- views ----------
  const V = {};
  V.today = () => {
    const d = today(), wk = C.addDays(d, 7);
    const tasks = S.tasks.filter(t => !t.done && t.date && t.date <= d).sort(byWhen);
    const next = S.tasks.filter(t => !t.done && t.date > d).sort(byWhen).slice(0, 3);
    const habits = S.habits.filter(h => C.scheduled(h, d)), todo = habits.filter(h => !C.habitDone(h, d));
    const bills = S.bills.filter(b => b.due <= wk).sort((a, b) => a.due.localeCompare(b.due));
    const n = tasks.length + todo.length + bills.filter(b => b.due <= d).length;
    const fresh = !S.tasks.length && !S.bills.length && !S.habits.length;
    return head(fresh ? 'What\'s on your mind?' : n ? `${plural(n, 'thing')} left today` : 'You\'re clear for today', fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }), btn('backup', 'Backup')) +
      `<div class="body two"><div class="col">${quickAdd()}
      ${card('To do', list(tasks.map(taskRow), fresh ? 'Type it above the way you\'d say it. Sorted picks out the day and time.' : 'Nothing due today.') +
        (next.length ? `<p class="group">Coming up</p><ul>${next.map(taskRow).join('')}</ul>` : ''), '<a href="#plan">All tasks</a>')}
      ${card('Habits', habits.length ? `<ul>${habits.map(h => `<li class="row">${habitTick(h, d)}<a class="grow" href="#habits">${esc(h.name)}${C.streak(h, d) > 1 ? `<small>${C.streak(h, d)} in a row</small>` : ''}</a></li>`).join('')}</ul>`
        : `<p class="soft">${S.habits.length ? 'None scheduled today.' : 'Medication, water, a walk: anything you want to keep up.'}</p>${S.habits.length ? '' : `<div class="btns">${btn('habit-add', 'Add a habit')}</div>`}`, '<a href="#habits">This week</a>')}
      </div><div class="col">${moneyCard()}
      ${card('Bills this week', list(bills.map(billRow), S.bills.length ? 'Nothing due in the next 7 days.' : 'Add your bills to see what\'s due.'), '<a href="#money">All bills</a>')}
      ${card('Stuck on something?', '<p class="soft">Repairs, paperwork, decisions, or a message you don\'t want to write.</p><div class="btns"><a class="btn" href="#figure">Figure it out</a></div>')}
      </div></div>`;
  };

  function moneyCard() {
    const u = C.untilPayday(S.money, S.bills, today());
    if (!u) return card('Left until payday', '<p class="soft">Enter what\'s in your account and your next payday. Sorted takes off the bills due before then.</p><div class="btns">' + btn('money-setup', 'Set it up', 'main') + '</div>');
    if (u.passed) return card('Did you get paid?', `<p class="soft">Your payday was ${when(S.money.payday).toLowerCase() === 'today' ? 'today' : when(S.money.payday)}. Your balance here is ${cash(S.money.balance)}.</p><div class="btns">${S.money.payAmount ? btn('paid', `Add ${cash(S.money.payAmount)}`, 'main') : ''}${btn('money-setup', 'Update balance', S.money.payAmount ? '' : 'main')}</div>`);
    return card('Left until payday', `<p class="big num ${u.left < 0 ? 'bad' : ''}">${cash(u.left)}</p>
      <p>${u.left < 0 ? `You're short by ${cash(-u.left)}. <a href="#guide/debt" style="color:inherit">See what you can do</a>` : `About ${cash(u.perDay)} a day for ${plural(u.days, 'day')}`}</p>
      <p class="soft">${cash(S.money.balance)} balance, minus ${cash(u.billTotal)} for ${plural(u.count, 'bill')} due before ${fmt(S.money.payday, { month: 'short', day: 'numeric' })}</p>`, btn('money-setup', 'Update', 'small'));
  }

  V.plan = () => {
    const d = today(), open = S.tasks.filter(t => !t.done).sort(byWhen), wk = C.addDays(d, 7);
    const groups = [['Overdue', t => t.date && t.date < d], ['Today', t => t.date === d], ['Next 7 days', t => t.date > d && t.date <= wk], ['Later', t => t.date > wk], ['No date', t => !t.date]]
      .map(([n, f]) => [n, open.filter(f)]).filter(g => g[1].length);
    const done = S.tasks.filter(t => t.done).sort((a, b) => b.done.localeCompare(a.done));
    return head('Plan', open.length ? `${plural(open.length, 'open task')}` : 'Nothing waiting on you', btn('ics', 'Send to calendar')) +
      `<div class="body two"><div class="col">${quickAdd()}
      <section class="card">${groups.map(([n, ts]) => `<h2 class="group">${n}</h2><ul>${ts.map(taskRow).join('')}</ul>`).join('') || '<p class="soft">Add the first thing you\'re trying not to forget.</p>'}</section></div>
      <div class="col">${card('Something big?', '<p class="soft">List the small steps, one per line. Each becomes its own task.</p><div class="btns">' + btn('split', 'Break it down') + '</div>')}
      ${card('Phone alerts', '<p class="soft">Send to calendar saves your dated tasks and bills as a file. Open it and your calendar app will alert you, even when Sorted is closed. Later changes here don\'t update the calendar.</p>')}
      ${done.length ? card('Done', `<ul>${done.slice(0, 15).map(taskRow).join('')}</ul>`, btn('clear-done', 'Clear', 'small')) : ''}</div></div>`;
  };

  V.money = () => {
    const d = today(), mo = d.slice(0, 7), bills = [...S.bills].sort((a, b) => a.due.localeCompare(b.due));
    const mine = S.spends.filter(x => x.date.startsWith(mo)), total = mine.reduce((t, x) => t + x.amount, 0), by = {};
    mine.forEach(x => { by[x.cat] = (by[x.cat] || 0) + x.amount; });
    const cats = Object.entries(by).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...cats.map(c => c[1]));
    const subs = S.bills.filter(b => b.sub), subYear = subs.reduce((t, b) => t + C.yearly(b), 0);
    const recent = [...S.spends].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    return head('Money', S.money.balance == null ? 'Know what you can spend' : `${cash(S.money.balance)} balance`, btn('spend-add', 'Log spending')) +
      `<div class="body two"><div class="col">${moneyCard()}
      ${card('Bills', list(bills.map(billRow), 'Rent, phone, insurance, streaming: add each one with its next due date.'), btn('bill-add', 'Add bill', 'small'))}
      ${subs.length ? card('Subscriptions', `<p><b class="num">${cash(subYear)}</b> a year for ${plural(subs.length, 'subscription')}</p><ul>${[...subs].sort((a, b) => C.yearly(b) - C.yearly(a)).map(b => `<li class="row"><button class="grow" data-act="bill-edit" data-id="${b.id}">${esc(b.name)}</button><span class="num soft">${cash(C.yearly(b))} a year</span></li>`).join('')}</ul>`) : ''}
      </div><div class="col">${card(`Spent in ${fmt(d, { month: 'long' })}`, cats.length ? `<p class="big num">${cash(total)}</p>${cats.map(([n, v]) => `<div class="cat"><span>${esc(n)}</span><span class="num">${cash(v)}</span><div class="bar"><i style="width:${Math.max(0, v / max * 100)}%"></i></div></div>`).join('')}` : '<p class="soft">Nothing logged this month. Paid bills count here too.</p>')}
      ${recent.length ? card('Recent', `<ul>${recent.map(x => `<li class="row"><button class="grow" data-act="spend-edit" data-id="${x.id}">${esc(x.note || x.cat)}<small>${x.note ? `${esc(x.cat)}, ${when(x.date).replace(/^(Today|Yesterday)$/, y => y.toLowerCase())}` : when(x.date)}</small></button><span class="num">${cash(x.amount)}</span></li>`).join('')}</ul>`) : ''}</div></div>`;
  };

  V.habits = () => {
    const d = today(), day = S.days[d] || {}, week = Array.from({ length: 7 }, (_, i) => C.addDays(d, i - 6));
    const todays = S.habits.filter(h => C.scheduled(h, d)), got = todays.filter(h => C.habitDone(h, d)).length;
    const last = Array.from({ length: 14 }, (_, i) => C.addDays(d, i - 13)), slept = last.filter(x => S.days[x] && S.days[x].sleep != null);
    const avg = slept.reduce((t, x) => t + S.days[x].sleep, 0) / slept.length, top = Math.max(10, ...slept.map(x => S.days[x].sleep));
    return head('Habits', todays.length ? `${got} of ${todays.length} done today` : 'Small things, kept up', btn('habit-add', 'Add habit')) +
      `<div class="body two"><div class="col"><section class="card">${S.habits.map(h => `<div class="habit"><div class="row">${habitTick(h, d)}<button class="grow" data-act="habit-edit" data-id="${h.id}">${esc(h.name)}<small>${C.streak(h, d) ? `${C.streak(h, d)} in a row` : 'No streak yet'}${h.target > 1 ? `, ${h.target} times a day` : ''}</small></button></div>
        <div class="week">${week.map(x => { const ok = C.habitDone(h, x), on = C.scheduled(h, x); return `<button data-act="habit" data-id="${h.id}" data-v="${x}" class="${ok ? 'on' : on ? '' : 'off'} ${x === d ? 'now' : ''}" aria-pressed="${ok}" aria-label="${esc(h.name)}, ${fmt(x, { weekday: 'long' })}">${DOW[C.weekday(x)]}<br>${ok ? '✓' : h.log[x] ? `${h.log[x]}/${h.target}` : on ? '·' : ''}</button>`; }).join('')}</div></div>`).join('')
        || `<p class="soft">Start with one. Medication, a walk, and being in bed by 11 all work well.</p><div class="btns">${btn('habit-add', 'Add a habit', 'main')}</div>`}</section></div>
      <div class="col">${card('How was today?', `<p class="lab">Sleep last night</p><div class="step">${btn('sleep', '−', '', 'data-v="-0.5" aria-label="Half an hour less"')}<b class="num">${day.sleep == null ? 'Not set' : day.sleep + ' h'}</b>${btn('sleep', '+', '', 'data-v="0.5" aria-label="Half an hour more"')}</div>
        <p class="lab">Mood</p><div class="seg">${MOODS.map((m, i) => `<button data-act="mood" data-v="${i + 1}" aria-pressed="${day.mood === i + 1}">${m}</button>`).join('')}</div>
        <label class="lab" for="note">Note</label><textarea id="note" data-live="note" maxlength="2000" placeholder="Anything worth remembering">${esc(day.note || '')}</textarea>`)}
      ${slept.length ? card('Sleep, last 14 days', `<p>${avg.toFixed(1)} hours on average</p><div class="bars">${last.map(x => { const v = (S.days[x] || {}).sleep, t = `${fmt(x, { weekday: 'short', month: 'short', day: 'numeric' })}: ${v == null ? 'not logged' : v + ' h'}`; return `<div tabindex="0" role="img" aria-label="${t}"><i style="height:${v ? v / top * 100 : 0}%"></i><span>${t}</span></div>`; }).join('')}</div><div class="axis" aria-hidden="true">${last.map(x => `<span>${DOW[C.weekday(x)][0]}</span>`).join('')}</div>`) : ''}
      ${Object.entries(S.days).some(([k, v]) => k < d && (v.mood || v.note)) ? card('Earlier', `<ul>${Object.entries(S.days).filter(([k, v]) => k < d && (v.mood || v.note)).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7).map(([k, v]) => `<li class="row"><div class="grow">${v.mood ? MOODS[v.mood - 1] : ''}${v.mood && v.note ? '. ' : ''}${esc(v.note)}<small>${when(k)}</small></div></li>`).join('')}</ul>`) : ''}</div></div>`;
  };

  let search = '';
  const guideList = () => {
    const ws = search.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !['the', 'and', 'won', 'not', 'for', 'with', 'how', 'can', 'don', 'isn', 'have', 'what', 'about', 'someone'].includes(w));
    const hit = g => ws.reduce((n, w) => n + ((g.words + ' ' + g.title.toLowerCase()).split(/\W+/).some(x => x.length > 2 && (x.startsWith(w) || w.startsWith(x))) ? 1 : 0), 0);
    let gs = window.GUIDES;
    if (ws.length) {
      gs = gs.filter(hit).sort((a, b) => hit(b) - hit(a));
      if (!gs.length) return '<p class="soft">No built-in guide for that. Ask Claude, or break it into steps.</p>';
    }
    const row = g => `<li class="row"><a class="grow" href="#guide/${g.id}">${esc(g.title)}${(S.guides[g.id] || []).length ? `<small>${S.guides[g.id].length} of ${g.steps.length} steps done</small>` : ''}</a><span aria-hidden="true">›</span></li>`;
    return ws.length ? `<ul>${gs.map(row).join('')}</ul>` : ['Fix it', 'Paperwork'].map(n => `<p class="group">${n}</p><ul>${gs.filter(g => g.group === n).map(row).join('')}</ul>`).join('');
  };
  V.figure = () => head('Figure it out', 'Get from stuck to the next step') + `<div class="body two"><div class="col">
    ${card('What\'s going on?', `<textarea id="problem" data-live="search" aria-label="Describe the problem" placeholder="My sink won't drain">${esc(search)}</textarea><div class="btns">${btn('ask', 'Ask Claude', 'main')}${btn('split', 'Break into steps')}</div><p class="soft" style="margin-top:10px">Guides below match as you type. Ask Claude opens claude.ai with what you wrote, and nothing else from this app.</p>`)}
    ${card('Guides', `<div id="guides">${guideList()}</div>`)}</div>
    <div class="col">${card('Write a hard message', '<p class="soft">Answer two questions and get a draft you can edit.</p><ul>' + window.MESSAGES.map(m => `<li class="row"><a class="grow" href="#message/${m.id}">${m.name}</a><span aria-hidden="true">›</span></li>`).join('') + '</ul>')}
    ${card('Decisions', list(S.decisions.map(x => { const r = C.scoreDecision(x); return `<li class="row"><a class="grow" href="#decide/${x.id}">${esc(x.title)}${r.length > 1 && x.criteria.length ? `<small>${r[0].score === r[1].score ? 'Tied' : 'Leading: ' + esc(r[0].name)}</small>` : ''}</a><span aria-hidden="true">›</span></li>`; }), 'Compare your options on what matters to you.'), btn('decide-add', 'New', 'small'))}</div></div>`;
  const back = '<a href="#figure">Back to Figure it out</a>';

  V.guide = id => {
    const g = window.GUIDES.find(x => x.id === id); if (!g) return V.figure();
    const done = S.guides[id] || [];
    return head(esc(g.title), back) + `<div class="body two"><div class="col"><section class="card"><ol class="steps">${g.steps.map((s, i) => `<li><button data-act="guide-step" data-id="${id}" data-v="${i}" aria-pressed="${done.includes(i)}"><i>${done.includes(i) ? '✓' : i + 1}</i><span>${esc(s)}</span></button></li>`).join('')}</ol>
      <div class="btns">${btn('guide-tasks', 'Add steps to my plan', '', `data-id="${id}"`)}${done.length ? btn('guide-reset', 'Start over', '', `data-id="${id}"`) : ''}</div></section></div>
      <div class="col"><section class="card stop"><h2>Stop and get help if</h2><p>${esc(g.stop)}</p></section></div></div>`;
  };

  let msg = {};
  V.message = id => {
    const m = window.MESSAGES.find(x => x.id === id); if (!m) return V.figure();
    if (msg.id !== id) msg = { id, to: msg.to || '', from: msg.from || '', about: '', want: '', draft: '' };
    const f = (k, l, ph) => `<label class="lab" for="m-${k}">${l}</label><input id="m-${k}" name="${k}" value="${esc(msg[k])}" placeholder="${esc(ph)}" autocomplete="off">`;
    return head(m.name, back) + `<div class="body two"><div class="col"><section class="card"><form data-form="message">${f('to', 'Who is it to?', 'Sam')}${f('about', ...m.about)}${f('want', ...m.want)}${f('from', 'Sign it as (optional)', 'Your name')}<p class="err" role="alert"></p><div class="btns"><button class="btn main">Write draft</button></div></form></section></div>
      <div class="col">${msg.draft ? card('Your draft', `<textarea id="draft" data-live="draft" aria-label="Draft" style="min-height:290px">${esc(msg.draft)}</textarea><div class="btns">${btn('copy', 'Copy', 'main')}</div>`) : ''}</div></div>`;
  };

  V.decide = id => {
    const x = S.decisions.find(d => d.id === id); if (!x) return V.figure();
    const r = C.scoreDecision(x), ready = x.options.length > 1 && x.criteria.length;
    const a = `data-id="${id}"`, rates = [[1, '1, bad'], [2, '2'], [3, '3, okay'], [4, '4'], [5, '5, great']];
    return head(esc(x.title), back, btn('decide-del', 'Delete', '', a)) + `<div class="body two"><div class="col">
      ${card('Options', x.options.map(o => `<h3 style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">${esc(o.name)}${btn('opt-del', 'Remove', 'small', `${a} data-v="${o.id}" aria-label="Remove ${esc(o.name)}"`)}</h3>${x.criteria.map(c => `<div class="rate"><label for="r-${o.id}-${c.id}">${esc(c.name)}</label><select id="r-${o.id}-${c.id}" data-rate="${id}" data-o="${o.id}" data-c="${c.id}">${opts(rates, o.ratings[c.id])}</select></div>`).join('')}`).join('') || '<p class="soft">Add at least two things you\'re choosing between.</p>', btn('opt-add', 'Add option', 'small', a))}</div>
      <div class="col">${ready ? card(r[0].score === r[1].score ? 'It\'s a tie' : `${esc(r[0].name)} comes out ahead`, r.map(o => `<div class="cat"><span>${esc(o.name)}</span><span class="num">${o.score} of 100</span><div class="bar"><i style="width:${o.score}%"></i></div></div>`).join('') + '<p class="soft">If this disappoints you, that tells you something too.</p>') : ''}
      ${card('What matters', x.criteria.map(c => `<div class="rate"><span><label for="w-${c.id}">${esc(c.name)}</label></span><select id="w-${c.id}" data-weight="${id}" data-c="${c.id}">${opts([[1, 'A little'], [2, 'Matters'], [3, 'A lot']], c.weight)}</select></div>`).join('') || '<p class="soft">Cost, time, how it feels: add what you\'ll judge by.</p>', `<span>${x.criteria.length ? btn('crit-del', 'Remove', 'small', a) : ''} ${btn('crit-add', 'Add', 'small', a)}</span>`)}</div></div>`;
  };

  // ---------- routing & render ----------
  const ICON = {
    today: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
    plan: '<path d="m3 6 1.5 1.5L7 5M3 13l1.5 1.5L7 12M11 6h10M11 13h10M11 20h10M4 20h2"/>',
    money: '<rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M2.5 10.5h19M6.5 15h3"/>',
    habits: '<path d="M20 11.5A8.5 8.5 0 1 1 15 4.6"/><path d="m8.5 11.5 3 3L21 5"/>',
    figure: '<path d="M9 18h6M10 21.5h4M8.5 15C6.800 13.800 5.500 12 5.500 9.500a6.500 6.500 0 0 1 13 0c0 2.500-1.300 4.300-3 5.500z"/>'
  };
  const TABS = [['today', 'Today'], ['plan', 'Plan'], ['money', 'Money'], ['habits', 'Habits'], ['figure', 'Figure out']];
  const route = () => { const [v, id] = location.hash.slice(1).split('/'); return Object.hasOwn(V, v) ? [v, id] : ['today']; };
  let shownDay;
  function render() {
    const [v, id] = route(), tab = ['guide', 'message', 'decide'].includes(v) ? 'figure' : v, el = document.activeElement;
    // keep keyboard focus on the same control after redrawing
    const sel = el && $('#main').contains(el) ? (el.id ? '#' + CSS.escape(el.id) : el.dataset.act ? ['act', 'id', 'v'].filter(k => el.dataset[k] != null).map(k => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('') : '') : '';
    const typed = $('#quick') ? $('#quick').value : '';
    document.body.dataset.tone = tab; shownDay = today();
    $('#nav').innerHTML = '<div class="brand">Sorted</div>' + TABS.map(([k, n]) => `<a href="#${k}" data-tone="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${n}</a>`).join('');
    $('#main').innerHTML = V[v](id);
    document.title = tab === 'today' ? 'Sorted' : `${TABS.find(t => t[0] === tab)[1]} - Sorted`;
    if (typed && $('#quick')) { $('#quick').value = typed; hint(); }
    if (sel) { const again = $('#main ' + sel); if (again) again.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); });
  window.addEventListener('storage', e => { if (e.key === KEY) { S = load(); undoTo = null; toast(''); render(); } });
  const roll = () => { if (shownDay !== today()) render(); };
  setInterval(roll, 60000); document.addEventListener('visibilitychange', roll);

  // ---------- dialog forms ----------
  let onSubmit, onDelete;
  function form(title, fields, submit, o = {}) {
    const one = f => {
      const id = 'f-' + f.k, common = `id="${id}" name="${f.k}"`;
      if (f.type === 'pair') return `<div class="pair">${f.of.map(x => `<div>${one(x)}</div>`).join('')}</div>`;
      if (f.type === 'check') return `<label class="one"><input type="checkbox" ${common} ${f.v ? 'checked' : ''}>${f.label}</label>`;
      if (f.type === 'days') return `<span class="lab">${f.label}</span><div class="checks">${DOW.map((d, i) => `<label><input type="checkbox" name="${f.k}" value="${i}" ${f.v.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div>`;
      const v = esc(f.v == null ? '' : f.v), ph = f.ph ? `placeholder="${esc(f.ph)}"` : '';
      return `<label class="lab" for="${id}">${f.label}</label>` + (f.type === 'select' ? `<select ${common}>${opts(f.of, f.v)}</select>`
        : f.type === 'area' ? `<textarea ${common} ${ph} rows="6">${v}</textarea>`
        : `<input ${common} type="${f.type === 'money' ? 'text' : f.type || 'text'}" ${f.type === 'money' ? 'inputmode="decimal"' : 'maxlength="300"'} ${f.attrs || ''} value="${v}" ${ph} autocomplete="off">`) +
        (f.hint ? `<p class="soft">${f.hint}</p>` : '');
    };
    onSubmit = submit; onDelete = o.del;
    $('#dlg').innerHTML = `<form data-form="dialog" novalidate><h2 id="dlg-title">${title}</h2>${o.intro ? `<p class="soft">${o.intro}</p>` : ''}${fields.map(one).join('')}<p class="err" role="alert"></p>
      <div class="btns"><button class="btn main">${o.ok || 'Save'}</button>${btn('close', 'Cancel')}${o.del ? btn('form-del', 'Delete', 'del') : ''}</div></form>`;
    $('#dlg').showModal();
  }
  const need = m => { throw { say: m }; };
  const amount = (v, what) => { const c = C.parseMoney(v); return c == null ? need(`Enter ${what} as a number, like 45.50.`) : c; };
  const day = v => C.isDate(v) ? v : need('Pick a date.');
  const find = (k, id) => S[k].find(x => x.id === id);
  const drop = (k, id) => { S[k] = S[k].filter(x => x.id !== id); };

  function editTask(t) {
    form('Edit task', [{ k: 'title', label: 'Task', v: t.title }, { type: 'pair', of: [{ k: 'date', label: 'Date', type: 'date', v: t.date }, { k: 'time', label: 'Time', type: 'time', v: t.time }] },
      { k: 'repeat', label: 'Repeat', type: 'select', of: REPEAT, v: t.repeat }], f => {
      const title = f.title.trim() || need('Give the task a name.');
      if ((f.repeat || f.time) && !f.date) need('Pick a date to go with that.');
      change(() => Object.assign(find('tasks', t.id), { title, date: f.date, time: f.time, repeat: f.repeat, anchor: f.date === t.date ? t.anchor : +f.date.slice(8) }));
    }, { del: () => change(() => drop('tasks', t.id), 'Task deleted') });
  }
  function editBill(b) {
    const x = b || { name: '', amount: '', due: '', freq: 'monthly', sub: false };
    form(b ? 'Edit bill' : 'Add a bill', [{ k: 'name', label: 'Name', v: x.name, ph: 'Rent' }, { type: 'pair', of: [{ k: 'amount', label: 'Amount', type: 'money', v: plain(x.amount), ph: '45.50' }, { k: 'due', label: 'Next due', type: 'date', v: x.due }] },
      { k: 'freq', label: 'How often', type: 'select', of: FREQ, v: x.freq }, { k: 'sub', label: 'This is a subscription I could cancel', type: 'check', v: x.sub }], f => {
      const v = { name: f.name.trim() || need('Name the bill.'), amount: Math.abs(amount(f.amount, 'the amount')), due: day(f.due), freq: f.freq, sub: !!f.sub };
      v.anchor = b && b.due === v.due ? b.anchor : +v.due.slice(8);
      change(() => b ? Object.assign(find('bills', b.id), v) : S.bills.push({ id: C.uid(), ...v }));
    }, { del: b && (() => change(() => drop('bills', b.id), 'Bill deleted')) });
  }
  const adjust = c => { if (S.money.balance != null) S.money.balance += c; };
  function editSpend(x) {
    const cats = [...CATS, ...(x && !CATS.includes(x.cat) ? [x.cat] : [])];
    form(x ? 'Edit spending' : 'Log spending', [{ type: 'pair', of: [{ k: 'amount', label: 'Amount', type: 'money', v: x ? plain(x.amount) : '', ph: '12.50' }, { k: 'date', label: 'Date', type: 'date', v: x ? x.date : today() }] },
      { k: 'cat', label: 'Category', type: 'select', of: cats.map(c => [c, c]), v: x ? x.cat : 'Groceries' }, { k: 'note', label: 'Note (optional)', v: x && x.note, ph: 'Lunch with Sam', hint: S.money.balance == null ? '' : 'This also comes off your balance.' }], f => {
      const v = { amount: amount(f.amount, 'the amount'), date: day(f.date), cat: f.cat, note: f.note.trim() };
      if (v.amount <= 0) need('Enter an amount above zero.');
      change(() => {
        if (x) { const y = find('spends', x.id); adjust(y.amount - v.amount); Object.assign(y, v); }
        else { S.spends.push({ id: C.uid(), ...v }); adjust(-v.amount); }
      });
    }, { del: x && (() => change(() => { adjust(x.amount); drop('spends', x.id); }, S.money.balance == null ? 'Spending deleted' : 'Deleted and added back to your balance')) });
  }
  function editMoney() {
    const m = S.money, cur = ['USD', 'CAD', 'GBP', 'EUR', 'AUD', 'NZD', 'JMD', 'TTD', 'NGN', 'GHS', 'ZAR', 'INR', 'MXN', 'PHP'];
    form('Balance and payday', [{ k: 'balance', label: 'In your account now', type: 'money', v: plain(m.balance), ph: '850' },
      { type: 'pair', of: [{ k: 'payday', label: 'Next payday', type: 'date', v: m.payday > today() ? m.payday : m.payday ? C.advancePast(m.payday, m.payFreq, m.payAnchor, today()) : '' }, { k: 'pay', label: 'Usual pay (optional)', type: 'money', v: plain(m.payAmount || '') }] },
      { type: 'pair', of: [{ k: 'freq', label: 'Paid', type: 'select', of: PAY, v: m.payFreq }, { k: 'cur', label: 'Currency', type: 'select', of: [...new Set([...cur, m.currency])].map(c => [c, c]), v: m.currency }] }], f => {
      const balance = amount(f.balance, 'your balance'), payday = day(f.payday);
      if (payday <= today()) need('Pick a payday after today.');
      const payAmount = f.pay.trim() ? Math.abs(amount(f.pay, 'your pay')) : 0;
      change(() => Object.assign(S.money, { balance, payday, payAmount, payFreq: f.freq, currency: f.cur, payAnchor: payday === m.payday ? m.payAnchor : +payday.slice(8) }));
    }, { intro: 'You type this in. Sorted never connects to your bank.' });
  }
  function editHabit(h) {
    const x = h || { name: '', target: 1, days: [0, 1, 2, 3, 4, 5, 6] };
    form(h ? 'Edit habit' : 'Add a habit', [{ k: 'name', label: 'Habit', v: x.name, ph: 'Take medication' }, { k: 'target', label: 'Times a day', type: 'select', of: Array.from({ length: 12 }, (_, i) => [i + 1, i + 1]).concat(x.target > 12 ? [[x.target, x.target]] : []), v: x.target }, { k: 'days', label: 'On these days', type: 'days', v: x.days }], (f, fd) => {
      const v = { name: f.name.trim() || need('Name the habit.'), target: +f.target, days: fd.getAll('days').map(Number) };
      if (!v.days.length) need('Pick at least one day.');
      change(() => h ? Object.assign(find('habits', h.id), v) : S.habits.push({ id: C.uid(), log: {}, ...v }));
    }, { del: h && (() => change(() => drop('habits', h.id), 'Habit deleted')) });
  }

  function download(name, type, text) {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const newTask = p => ({ id: C.uid(), title: p.title, date: p.date || '', time: p.time || '', repeat: p.repeat || '', anchor: p.date ? +p.date.slice(8) : 0, done: '' });
  function hint() {
    const t = $('#quick').value.trim(), p = t && C.parseQuick(t, today(), nowHM());
    $('#quick-hint').textContent = p && p.date ? `${p.title}: ${taskWhen(p)}` : '';
  }

  // ---------- actions ----------
  const A = {
    undo() { if (undoTo) { S = JSON.parse(undoTo); undoTo = null; toast(''); save(); render(); } },
    close() { $('#dlg').close(); },
    'form-del'() { const f = onDelete; $('#dlg').close(); f(); },
    'task-edit': id => editTask(find('tasks', id)),
    'task-tick'(id) {
      const t = find('tasks', id), d = today();
      if (t.done) return change(() => { t.done = ''; });
      if (!t.repeat) return change(() => { t.done = d; }, 'Done');
      const nx = C.advancePast(t.date, t.repeat, t.anchor, t.date > d ? t.date : d);
      change(() => { S.tasks.push({ ...t, id: C.uid(), repeat: '', done: d }); t.date = nx; }, `Done. Next one: ${when(nx)}`);
    },
    'clear-done'() { change(() => { S.tasks = S.tasks.filter(t => !t.done); }, 'Finished tasks cleared'); },
    split() {
      form('Break it down', [{ k: 'steps', label: 'Small steps, one per line', type: 'area', ph: 'Find the paperwork\nCall them tomorrow 10am\nSend the form by friday' }], f => {
        const ls = f.steps.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 50);
        if (!ls.length) need('Write at least one step.');
        change(() => ls.forEach(l => S.tasks.push(newTask(C.parseQuick(l.slice(0, 300), today(), nowHM())))), `Added ${plural(ls.length, 'task')} to your plan`);
      }, { ok: 'Add tasks', intro: search.trim() ? `For: ${esc(search.trim().slice(0, 200))}` : 'Make the first one something you could do in five minutes.' });
    },
    ics() {
      const ev = S.tasks.filter(t => !t.done && t.date).map(t => ({ ...t }))
        .concat(S.bills.map(b => ({ id: b.id, title: `${b.name} due (${cash(b.amount)})`, date: b.due, time: '', repeat: b.freq === 'once' ? '' : b.freq, anchor: b.anchor })));
      if (!ev.length) return toast('Add a task or bill with a date first.');
      download('sorted.ics', 'text/calendar', C.toICS(ev, new Date().toISOString().replace(/[-:]|\.\d+/g, '')));
      toast(`Saved ${plural(ev.length, 'event')}. Open sorted.ics to add them to your calendar.`);
    },
    'bill-add': () => editBill(), 'bill-edit': id => editBill(find('bills', id)),
    'bill-paid'(id) {
      const b = find('bills', id), nx = C.nextDate(b.due, b.freq, b.anchor);
      change(() => {
        S.spends.push({ id: C.uid(), date: today(), amount: b.amount, cat: 'Bills', note: b.name }); adjust(-b.amount);
        if (nx) b.due = nx; else drop('bills', id);
      }, nx ? `${b.name} paid. Next due ${when(nx)}` : `${b.name} paid`);
    },
    'spend-add': () => editSpend(), 'spend-edit': id => editSpend(find('spends', id)),
    'money-setup': editMoney,
    paid() { const m = S.money; change(() => { m.balance += m.payAmount; m.payday = C.advancePast(m.payday, m.payFreq, m.payAnchor, today()); }, `Added ${cash(m.payAmount)}`); },
    'habit-add': () => editHabit(), 'habit-edit': id => editHabit(find('habits', id)),
    habit(id, d) { change(() => { const h = find('habits', id), n = (h.log[d] || 0) + 1; if (n > h.target) delete h.log[d]; else h.log[d] = n; }); },
    sleep(_, v) { change(() => { const x = dayLog(); x.sleep = x.sleep == null ? 7 : Math.min(24, Math.max(0, x.sleep + +v)); }); },
    mood(_, v) { change(() => { const x = dayLog(); x.mood = x.mood === +v ? null : +v; }); },
    ask() {
      const t = search.trim(); if (!t) { $('#problem').focus(); return toast('Write what\'s going on first.'); }
      window.open('https://claude.ai/new?q=' + encodeURIComponent(`Help me with this problem: ${t.slice(0, 3000)}\n\nAsk me anything you need to know, then give me clear steps, starting with the easiest.`), '_blank', 'noopener');
    },
    'guide-step'(id, v) { change(() => { const s = S.guides[id] || []; S.guides[id] = s.includes(+v) ? s.filter(x => x !== +v) : [...s, +v]; }); },
    'guide-reset'(id) { change(() => { delete S.guides[id]; }, 'Steps cleared'); },
    'guide-tasks'(id) {
      const g = window.GUIDES.find(x => x.id === id), left = g.steps.filter((_, i) => !(S.guides[id] || []).includes(i));
      if (!left.length) return toast('Every step is already done.');
      change(() => left.forEach(s => S.tasks.push(newTask({ title: s }))), `Added ${plural(left.length, 'step')} to your plan`);
    },
    async copy() {
      try { await navigator.clipboard.writeText(msg.draft); toast('Copied'); }
      catch (e) { $('#draft').select(); toast(document.execCommand('copy') ? 'Copied' : 'Couldn\'t copy. The text is selected, so copy it from there.'); }
    },
    'decide-add'() {
      form('New decision', [{ k: 'title', label: 'What are you deciding?', ph: 'Which apartment to take' }, { k: 'o', label: 'Options, one per line', type: 'area', ph: 'Oak Street\nRiver Road' }, { k: 'c', label: 'What matters, one per line', type: 'area', ph: 'Cost\nCommute\nHow it feels' }], f => {
        const title = f.title.trim() || need('Say what you\'re deciding.'), lines = s => s.split('\n').map(x => x.trim().slice(0, 300)).filter(Boolean).slice(0, 12);
        const criteria = lines(f.c).map(name => ({ id: C.uid(), name, weight: 2 }));
        const options = lines(f.o).map(name => ({ id: C.uid(), name, ratings: Object.fromEntries(criteria.map(c => [c.id, 3])) })), id = C.uid();
        change(() => S.decisions.push({ id, title, criteria, options })); location.hash = 'decide/' + id;
      }, { ok: 'Compare' });
    },
    'decide-del'(id) { location.hash = 'figure'; change(() => drop('decisions', id), 'Decision deleted'); },
    'opt-add'(id) { form('Add an option', [{ k: 'n', label: 'Option' }], f => { const n = f.n.trim() || need('Name the option.'); change(() => { const x = find('decisions', id); x.options.push({ id: C.uid(), name: n, ratings: Object.fromEntries(x.criteria.map(c => [c.id, 3])) }); }); }, { ok: 'Add' }); },
    'opt-del'(id, v) { change(() => { const x = find('decisions', id); x.options = x.options.filter(o => o.id !== v); }, 'Option removed'); },
    'crit-add'(id) { form('What else matters?', [{ k: 'n', label: 'Name', ph: 'Cost' }], f => { const n = f.n.trim() || need('Give it a name.'); change(() => { const x = find('decisions', id), c = C.uid(); x.criteria.push({ id: c, name: n, weight: 2 }); x.options.forEach(o => { o.ratings[c] = 3; }); }); }, { ok: 'Add' }); },
    'crit-del'(id) { form('Remove something', [{ k: 'c', label: 'Which one?', type: 'select', of: find('decisions', id).criteria.map(c => [c.id, c.name]) }], f => change(() => { const x = find('decisions', id); x.criteria = x.criteria.filter(c => c.id !== f.c); }, 'Removed'), { ok: 'Remove' }); },
    backup() {
      onSubmit = null;
      $('#dlg').innerHTML = `<form><h2 id="dlg-title">Backup</h2><p class="soft">Everything stays in this browser, on this device. Clearing your browser data erases it, so save a copy now and then. To use Sorted on another device, save a backup here and open it there.</p>
        <div class="btns">${btn('export', 'Save backup', 'main')}${btn('import', 'Open backup')}${btn('close', 'Close')}</div><p class="soft" style="margin-top:12px">The file isn't encrypted. Keep it somewhere private.</p></form>`;
      $('#dlg').showModal();
    },
    export() { download(`sorted-backup-${today()}.json`, 'application/json', JSON.stringify({ app: 'sorted', ...S })); $('#dlg').close(); toast('Backup saved to your downloads'); },
    import() {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => {
        $('#dlg').close();
        let raw; try { raw = JSON.parse(await i.files[0].text()); } catch (e) { /* reported below */ }
        if (!raw || raw.app !== 'sorted') return toast('That isn\'t a Sorted backup. Nothing was changed.');
        change(() => { S = C.normalize(raw); }, 'Backup opened. It replaced what was here.');
      };
      i.click();
    }
  };
  const dayLog = () => S.days[today()] || (S.days[today()] = { sleep: null, mood: null, note: '' });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b) A[b.dataset.act](b.dataset.id, b.dataset.v);
    else if (e.target === $('#dlg') && !$('#dlg form [name]')) $('#dlg').close();
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target), f = Object.fromEntries(fd), kind = e.target.dataset.form;
    if (kind === 'quick') {
      if (!f.t.trim()) return;
      $('#quick').value = '';
      const p = C.parseQuick(f.t, today(), nowHM());
      change(() => S.tasks.push(newTask(p)), p.date ? `Added for ${taskWhen(p).replace(/^(Today|Tomorrow)/, x => x.toLowerCase())}` : 'Added to Plan');
      $('#quick').focus();
    } else if (kind === 'dialog') {

      try { onSubmit(f, fd); $('#dlg').close(); } catch (x) { if (!x.say) throw x; $('#dlg .err').textContent = x.say; }
    } else if (kind === 'message') {
      const m = window.MESSAGES.find(x => x.id === msg.id), t = k => f[k].trim().replace(/[.!\s]+$/, '');
      Object.assign(msg, f);
      if (!t('about') || (!t('want') && !m.optional)) { e.target.querySelector('.err').textContent = 'Answer both questions so the draft makes sense.'; return; }
      const fill = m.text.replace(/\[\[([\s\S]*?)\]\]/g, t('want') ? (_, x) => x : '').replace(/\{(\w+)\}/g, (_, k) => t(k));
      msg.draft = `Hi${t('to') ? ' ' + t('to') : ''},\n\n${fill}${t('from') ? '\n\n' + t('from') : ''}`;
      render(); $('#draft').focus({ preventScroll: true }); $('#draft').scrollIntoView({ block: 'center' });
    }
  });
  document.addEventListener('input', e => {
    const k = e.target.dataset.live;
    if (e.target.id === 'quick') hint();
    else if (k === 'note') { dayLog().note = e.target.value; save(); if (undoTo) { undoTo = null; toast(''); } }
    else if (k === 'draft') msg.draft = e.target.value;
    else if (k === 'search') { search = e.target.value; $('#guides').innerHTML = guideList(); }
  });
  document.addEventListener('change', e => {
    const d = e.target.dataset;
    if (d.rate) change(() => { find('decisions', d.rate).options.find(o => o.id === d.o).ratings[d.c] = +e.target.value; });
    if (d.weight) change(() => { find('decisions', d.weight).criteria.find(c => c.id === d.c).weight = +e.target.value; });
  });

  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { /* works without offline support */ });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
