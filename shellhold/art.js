// Shellhold: every picture in the game is drawn here with canvas paths. No image files.
const TW = 32, TH = 16;
const iso = (x, y) => [(x - y) * TW, (x + y) * TH];
const unIso = (X, Y) => [(X / TW + Y / TH) / 2, (Y / TH - X / TW) / 2];
const TAU = Math.PI * 2, INK = 'rgba(38,18,46,.55)';
const P = s => new Path2D(s);
const pcache = {}, pp = s => pcache[s] || (pcache[s] = P(s));
const el = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, TAU); return p; };
const fill = (c, p, f) => { c.fillStyle = f; c.fill(typeof p === 'string' ? pp(p) : p); };
const line = (c, p, s, w = 2) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof p === 'string' ? pp(p) : p); };
const grad = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
const glow = (c, x, y, r, col, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,200,120,0)'); c.globalAlpha *= a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha /= a || 1; };
// a solid form lit from the upper left: shade, body, highlight, all clipped to the shape
function form(c, p, base, shade, light, k = 5) {
  if (typeof p === 'string') p = pp(p);
  c.save(); c.clip(p); c.fillStyle = shade; c.fill(p);
  c.save(); c.translate(-k, -k * .7); c.fillStyle = base; c.fill(p); c.restore();
  if (light) { c.globalAlpha = .55; c.lineWidth = k; c.strokeStyle = light; c.translate(k * .5, k * .5); c.beginPath(); c.stroke(p); c.globalAlpha = 1;
    c.translate(-k * .5, -k * .5); c.save(); c.translate(k * 1.1, k * 1.1); c.fillStyle = base; c.globalCompositeOperation = 'source-over'; c.fill(p); c.restore();
    c.save(); const inv = new Path2D(); inv.rect(-400, -400, 800, 800); inv.addPath(p, new DOMMatrix().translate(-k, -k * .7)); c.fillStyle = shade; c.fill(inv, 'evenodd'); c.restore(); }
  c.restore(); line(c, p, INK, 1.4);
}
const WOOD = ['#9a5b3c', '#6b3a34', '#d08a55'], STONE = ['#a79aa8', '#75677f', '#d8cbd0'], BRASS = ['#e0a33e', '#a9652f', '#ffe08a'];
const shadow = (c, x, y, a, b) => fill(c, el(x, y, a, b), 'rgba(30,20,60,.3)');
const post = (c, x, y, h, w = 5, m = WOOD) => form(c, P(`M${x - w} ${y - h}Q${x} ${y - h - 3} ${x + w} ${y - h}L${x + w * 1.15} ${y}Q${x} ${y + 4} ${x - w * 1.15} ${y}Z`), m[0], m[1], m[2], 3);
function lantern(c, x, y, r = 5) { line(c, P(`M${x} ${y - r - 7}V${y - r}`), '#5a3038', 1.5); glow(c, x, y, r * 5, 'rgba(255,205,110,.65)'); form(c, el(x, y, r, r * 1.15), '#ffd66e', '#f59a3c', '#fff6c8', 2); line(c, P(`M${x - r * .7} ${y - r}H${x + r * .7}M${x - r * .7} ${y + r}H${x + r * .7}`), '#7a4036', 2); }
function plot(c, s, l) { // trodden ground with edging that improves with level
  const a = s * TW - 5, b = s * TH - 2.5, d = k => P(`M0 ${-b * k}Q${a * .12} ${-b * k} ${a * k * .92} ${-3}Q${a * k} 0 ${a * k * .92} 3L${a * .1} ${b * k - 2}Q0 ${b * k} ${-a * .1} ${b * k - 2}L${-a * k * .92} 3Q${-a * k} 0 ${-a * k * .92} -3L${-a * .1} ${-b * k + 2}Z`);
  c.save(); c.translate(0, 3); fill(c, d(1), 'rgba(30,40,60,.35)'); c.restore();
  fill(c, d(1), l > 4 ? '#e2b45c' : l > 2 ? '#b3a3ab' : '#8f6a4d'); fill(c, d(.93), grad(c, -a, 0, a, 0, '#d3a873', '#b0805a'));
  const r = rng(s * 7); for (let i = 0; i < 9 * s; i++) { const u = (r() - .5) * s * .8, v = (r() - .5) * s * .8, q = iso(u, v); fill(c, el(q[0], q[1], 3 + r() * 5, 1.5 + r() * 2), r() < .5 ? 'rgba(110,70,60,.22)' : 'rgba(255,225,170,.25)'); }
}
function tuft(c, x, y, col = '#4d9a6a') { line(c, P(`M${x} ${y}q-1-6-5-8M${x} ${y}q0-7 1-11M${x} ${y}q2-5 6-7`), col, 2); }
function leafBall(c, x, y, r, m) { let p = ''; for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, b = (i - .5) / 9 * TAU, R = r * 1.22; p += i ? `Q${x + Math.cos(b) * R} ${y + Math.sin(b) * R * .85} ${x + Math.cos(a) * r} ${y + Math.sin(a) * r * .85}` : `M${x + r} ${y}`; }
  form(c, P(p + 'Z'), m[0], m[1], m[2], r * .22); const q = rng(x * 31 + r | 0); for (let i = 0; i < r * .5; i++) { const a = q() * TAU, d = q() * r * .8; line(c, P(`M${x + Math.cos(a) * d - 3} ${y + Math.sin(a) * d * .8}q3-4 6 0`), q() < .55 ? m[2] : m[1], 1.6); } }
const LEAF = ['#ee6a73', '#b43a68', '#ffb08a'], LEAF2 = ['#f58b62', '#c74a62', '#ffd08a'];

const SPR = {
  hearth(c, l) {
    plot(c, 3, l); shadow(c, 14, 6, 74, 28);
    for (const [x, y] of [[-52, 14], [46, 18], [2, 32]].slice(0, l)) form(c, el(x, y, 8, 5), ...STONE, 2);
    form(c, 'M-26-104C-20-62-30-26-62 4Q-44 6-34 0Q-34 14-46 22Q-22 22-14 12Q-4 26 10 26Q10 16 16 10Q30 20 52 14Q34 4 30-14C22-52 24-78 34-108Z', ...WOOD, 9);
    line(c, 'M-12-84C-8-56-14-32-24-12M12-88C6-66 8-44 14-22M-2-96C-2-84-4-76-4-70M20-60Q16-40 20-26', 'rgba(70,28,48,.45)', 2.4);
    glow(c, -2, -10, 44, 'rgba(255,190,90,.75)');
    form(c, 'M-17 14V-10Q-17-30-1-31Q15-30 15-9V16Q0 22-17 14Z', '#7a3b3a', '#54263a', '#b5654a', 3); fill(c, 'M-12 13V-9Q-12-25-1-26Q10-25 10-8V14Q0 18-12 13Z', grad(c, 0, -26, 0, 16, '#ffe9a0', '#ff9a4a')); line(c, 'M-1-26V16M-12-6H10', '#7a3b3a', 2.4);
    form(c, el(5, -52, 9, 11), '#ffd66e', '#f28a3c', '#fff4c0', 3); line(c, 'M5-63V-41M-4-52H14', '#6b3a34', 2.2);
    const k = .8 + l * .05;
    c.save(); c.translate(0, -112); c.scale(k, k);
    leafBall(c, 44, 6, 36, ['#cf4f70', '#8c2f62', '#f58b7a']); leafBall(c, -46, 2, 36, LEAF); if (l > 1) leafBall(c, 62, -26, 27, LEAF); if (l > 3) leafBall(c, -66, -26, 27, LEAF2); leafBall(c, 22, -40, 38, LEAF); leafBall(c, -20, -38, 42, LEAF2); if (l > 4) leafBall(c, 2, -72, 27, ['#ffb35c', '#e2695a', '#ffe59a']);
    c.restore();
    [[-54, -76], [50, -72], [-22, -68], [30, -84], [-78, -96], [74, -98]].slice(0, l).forEach(q => lantern(c, q[0], q[1], 5.5));
    if (l > 2) { form(c, 'M28-34L58-40L60-32L29-24Z', ...WOOD, 2); line(c, 'M30-34V-46M43-37V-48M57-40V-51M30-46L57-51', '#6b3a34', 2.4); }
    if (l > 5) { line(c, 'M0-196V-226', '#7a4036', 3); form(c, 'M1-226Q16-232 30-222Q18-218 30-210Q14-214 1-210Z', '#58d0c0', '#2b8f98', '#b8fff0', 3); }
  },
  well(c, l) {
    plot(c, 2, l); shadow(c, 8, 6, 44, 18);
    const g = ['#4fae7c', '#25706c', '#a6e58c'];
    form(c, 'M-4 6C-14-24-10-50-30-68L-24-72C-4-54-6-20 6 4Z', g[1], '#1b5560', g[0], 3);
    form(c, 'M-30-66C-52-72-58-48-44-34C-34-44-24-52-20-70Z', ...g, 6); line(c, 'M-26-66Q-42-58-46-40', '#c9f5a8', 2);
    if (l > 1) { form(c, 'M2 0C10-24 10-44 26-58L31-54C18-40 16-18 10 4Z', g[1], '#1b5560', g[0], 3); form(c, 'M26-58C48-72 60-50 48-32C42-42 34-48 26-54Z', ...g, 5); line(c, 'M30-56Q46-52 48-38', '#c9f5a8', 2); }
    if (l > 3) form(c, 'M-4-60C-14-86 14-94 18-74C10-68 4-62 2-54Z', ...g, 5);
    form(c, 'M-36-6Q-34 22 2 23Q38 22 40-6Z', ...(l > 4 ? BRASS : l > 2 ? STONE : WOOD), 7); form(c, el(2, -6, 38, 14), '#d8c0a8', '#8a6a68', '#fff0d0', 3);
    fill(c, el(2, -5, 32, 10.5), grad(c, -20, -14, 30, 6, '#c9fbff', '#4fc3e8', '#2a86c8')); line(c, 'M-18-7q8-4 16-1M4-1q8 2 14-1', 'rgba(255,255,255,.85)', 2);
  },
  tap(c, l) {
    plot(c, 2, l); shadow(c, 8, 8, 46, 18);
    form(c, 'M-42 4Q-32-6-30-44Q-6-54 18-44Q18-10 32 4Q12 4 8 14Q-4 6-14 16Q-18 4-42 4Z', ...WOOD, 7);
    form(c, el(-6, -45, 24, 9), '#e8b47a', '#a86a4a', '#ffe3a8', 2); line(c, el(-6, -45, 15, 5.4), '#a86a4a', 1.5); line(c, el(-6, -45, 7, 2.5), '#a86a4a', 1.5);
    line(c, 'M-18-32Q-24-16-20-2M-4-36Q-8-22-6-8', 'rgba(70,28,48,.45)', 2);
    line(c, 'M10-26L28-22', '#7a4036', 7); line(c, 'M10-27L28-23', '#e0a33e', 3);
    glow(c, 31, -2, 34, 'rgba(255,170,50,.6)'); form(c, el(31, 3, 17, 18), '#ffb637', '#d9661f', '#fff0a0', 5); fill(c, el(25, -4, 4, 6, .5), 'rgba(255,255,255,.75)'); form(c, 'M20-17H42V-10Q31-6 20-10Z', ...(l > 3 ? BRASS : WOOD), 2);
    if (l > 1) { form(c, 'M-34-14L-26-32L-19-12L-25-4Z', '#ffb637', '#d9661f', '#fff0a0', 3); }
    if (l > 2) form(c, 'M-15-50L-8-76L2-50Q-6-44-15-50Z', '#ffc24a', '#e0702a', '#fff3b0', 4);
    if (l > 4) { form(c, 'M0-48L10-68L14-46Q7-42 0-48Z', '#ffb637', '#d9661f', '#fff0a0', 3); lantern(c, -30, -58, 4); }
  },
  store(c, l) {
    plot(c, 2, l); shadow(c, 10, 6, 48, 18); const cap = l > 4 ? ['#7d4f9e', '#4a2c74', '#d9a8e8'] : l > 2 ? ['#2f9490', '#1c5a6c', '#94ecd0'] : ['#c98345', '#84483c', '#ffd592'];
    form(c, 'M-26-34C-26-14-34 2-34 10Q-18 22 0 22Q20 22 36 10C36 0 26-14 28-34Z', '#f3e0c4', '#c09a94', '#fffbe8', 7);
    form(c, 'M-12 20V0Q-11-13 1-13Q13-13 13 0V20Q0 24-12 20Z', ...WOOD, 3); line(c, 'M0-11V20M-10 6H12', '#54263a', 1.8); fill(c, el(8, 5, 2), '#ffd66e');
    form(c, 'M-56-30Q-50-50-24-58Q-10-64-12-84Q2-96 18-84Q14-64 30-58Q54-50 58-28Q46-18 30-24Q14-14 0-22Q-14-14-30-24Q-46-18-56-30Z', ...cap, 9);
    line(c, 'M-4-80Q-2-54-14-24M8-80Q10-54 18-24M-22-54Q-38-46-42-26M28-54Q44-46 46-26', cap[1], 2.6); line(c, 'M-48-34Q-38-48-24-53M-8-82Q2-90 13-83', cap[2], 3);
    if (l > 1) { form(c, el(38, 12, 9, 10), '#ffb637', '#d9661f', '#fff0a0', 3); form(c, el(24, 19, 8, 8), '#62cdee', '#2a7fc0', '#e0ffff', 3); }
    if (l > 3) lantern(c, -40, -10, 5); if (l > 5) form(c, el(2, -94, 7), ...BRASS, 2);
  },
  burrow(c, l) {
    plot(c, 3, l); shadow(c, 12, 8, 74, 28);
    form(c, 'M-72 10C-70-34-40-62 0-64C42-62 72-32 76 10Q40 32 0 32Q-42 32-72 10Z', '#d0a24c', '#8c5a4a', '#ffe08c', 11);
    const r = rng(4); for (let i = 0; i < 13; i++) tuft(c, -54 + r() * 104, -34 + r() * 30, r() < .5 ? '#f4d27a' : '#9a6a48');
    for (const [x, y] of [[-46, -18], [-30, -44], [48, -20], [34, -42]]) { fill(c, el(x, y, 4, 3), '#ffd7e6'); fill(c, el(x, y, 1.6), '#ff9a4a'); }
    form(c, el(0, 0, 34, 34), ...STONE, 5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(c, P(`M${Math.cos(a) * 27} ${Math.sin(a) * 27}L${Math.cos(a) * 34} ${Math.sin(a) * 34}`), '#75677f', 2); }
    form(c, el(0, 0, 26, 26), ...(l > 3 ? ['#2f9c9c', '#1c5f74', '#8df0d8'] : ['#c65a4c', '#84304a', '#ff9a72']), 5); line(c, 'M0-26V26M-13-22V22M13-22V22', 'rgba(50,20,50,.4)', 2); form(c, el(0, 0, 5), ...BRASS, 2);
    form(c, 'M-34 24Q0 38 34 24L30 34Q0 44-30 34Z', ...STONE, 2);
    post(c, 50, -32, 42, 3); form(c, 'M51-74Q68-82 84-70Q72-64 82-54Q66-60 51-52Z', '#ff7a5c', '#b83a5c', '#ffc08a', 4);
    if (l > 1) { form(c, 'M-46-44L-46-72H-32V-54Z', ...STONE, 3); }
    if (l > 2) lantern(c, -42, 6, 6); if (l > 3) lantern(c, 42, 6, 6);
    if (l > 4) { line(c, 'M-14-82L14-54M14-82L-14-54', '#54263a', 7); line(c, 'M-14-82L14-54M14-82L-14-54', '#e0a33e', 3.6); }
  },
  camp(c, l) {
    plot(c, 3, l); const t = l > 4 ? ['#8a5bd0', '#54329a', '#d0a8ff'] : l > 2 ? ['#36a3a0', '#1d6478', '#9af2d8'] : ['#e8a24e', '#aa5b3e', '#ffe09a'];
    const tent = (x, y, k) => { c.save(); c.translate(x, y); c.scale(k, 1); shadow(c, 6, 4, 32, 11); form(c, 'M-30 0Q-8-16 0-46Q8-16 32 2Q0 14-30 0Z', ...t, 7); fill(c, 'M-9 6Q-2-8 0-30Q5-8 10 7Z', '#4a2340'); line(c, 'M0-46V-54', '#6b3a34', 3); c.restore(); };
    tent(-44, -4, 1); if (l > 1) tent(46, -6, -1); if (l > 3) tent(2, -20, 1);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; form(c, el(2 + Math.cos(a) * 17, 18 + Math.sin(a) * 8, 5, 4), ...STONE, 2); }
    line(c, 'M-8 22L12 14M-8 14L12 22', '#54263a', 6); line(c, 'M-8 21L12 13M-8 13L12 21', '#9a5b3c', 3);
  },
  sling(c, l) {
    plot(c, 2, l); shadow(c, 8, 6, 40, 16);
    const m = l > 4 ? BRASS : STONE; form(c, 'M-34-6Q-34 20 0 22Q36 20 36-6Z', ...m, 6); form(c, el(1, -6, 35, 14), m[2], m[1], '#fff', 3); fill(c, el(1, -5, 29, 11), '#b9a4a0');
    form(c, 'M-6 2Q-5-14-6-22Q-24-32-26-56L-18-58Q-14-40 1-32Q14-40 18-60L26-58Q24-32 8-22Q7-10 9 3Q0 7-6 2Z', ...WOOD, 4);
    if (l > 2) { line(c, 'M-26-50L-17-52M17-54L26-52M-6-14H8', '#ffd66e', 4); } if (l > 1) { form(c, el(-20, 4, 6, 5), '#c78a4a', '#7f4a38', '#ffd39a', 2); form(c, el(-11, 8, 6, 5), '#c78a4a', '#7f4a38', '#ffd39a', 2); }
    if (l > 5) lantern(c, 28, -2, 4);
  },
  hive(c, l) {
    plot(c, 2, l); shadow(c, 8, 6, 34, 14); form(c, 'M-26 0Q-24 16 0 17Q26 16 28 0Q0-14-26 0Z', ...(l > 3 ? STONE : WOOD), 4);
    post(c, 0, 4, 44, 6); if (l > 1) line(c, 'M0-20Q18-22 24-36', '#7a4036', 4);
    form(c, 'M-24-44Q-32-60-20-74Q-14-94 0-96Q16-94 22-74Q32-60 26-44Q0-30-24-44Z', '#f2b441', '#c26a34', '#fff0a4', 7);
    line(c, 'M-27-56Q0-44 28-56M-23-70Q0-58 24-70M-15-84Q0-76 16-84', 'rgba(140,60,40,.6)', 2.6); fill(c, el(2, -52, 7, 6), '#4a2340');
    form(c, 'M-22-88Q0-116 24-88Q0-80-22-88Z', ...(l > 4 ? ['#8a5bd0', '#54329a', '#d0a8ff'] : LEAF), 4); if (l > 2) { form(c, el(26, -30, 9, 10), '#f2b441', '#c26a34', '#fff0a4', 3); fill(c, el(27, -28, 3), '#4a2340'); }
    for (const x of [-24, 22]) { tuft(c, x, 14); fill(c, el(x, 4, 3.4), '#ff9ac0'); }
  },
  gourd(c, l) {
    plot(c, 2, l); shadow(c, 10, 8, 46, 18); form(c, 'M-38 0Q-36 20 0 22Q38 20 40 0Q0-18-38 0Z', ...(l > 4 ? BRASS : WOOD), 5);
    const g = l > 2 ? ['#ef8a3c', '#a8443c', '#ffd58a'] : ['#7dbb58', '#38735a', '#dff08c'];
    form(c, 'M-34-12C-40-40-20-54 2-52C28-52 42-36 36-10C28 12-26 12-34-12Z', ...g, 8); line(c, 'M-20-44Q-32-18-16 4M-4-50Q-10-20 0 7M16-48Q24-20 14 5', g[1], 3);
    form(c, 'M-14-48L-18-70Q2-80 22-70L18-48Q2-40-14-48Z', ...g, 5); form(c, el(2, -70, 21, 8), g[2], g[1], '#fff', 2); fill(c, el(2, -69, 15, 5.4), '#3a1c38');
    if (l > 1) line(c, 'M-36-16Q0 4 38-14', '#7a4036', 5); if (l > 3) line(c, 'M-36-17Q0 3 38-15', '#ffd66e', 2);
    form(c, el(34, 12, 9, 8), ...g, 3); form(c, el(-34, 14, 7, 6), ...g, 2);
  },
  lens(c, l) {
    plot(c, 2, l); shadow(c, 8, 6, 38, 15); form(c, 'M-30-4Q-28 18 0 20Q30 18 32-4Q0-20-30-4Z', ...STONE, 5);
    line(c, 'M-20 4L-4-44M22 4L6-44M1 10V-40', '#54263a', 8); line(c, 'M-21 3L-5-44M21 3L5-44M0 9V-40', '#c77f4c', 4);
    glow(c, 1, -74, 62, 'rgba(255,225,130,.55)');
    if (l > 2) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; line(c, P(`M${1 + Math.cos(a) * 33} ${-74 + Math.sin(a) * 33}L${1 + Math.cos(a) * 42} ${-74 + Math.sin(a) * 42}`), '#e0a33e', 5); }
    form(c, el(1, -74, 33), ...BRASS, 5); fill(c, el(1, -74, 25), grad(c, -20, -98, 24, -50, '#fffbe0', '#ffd55e', '#ff8a5a')); line(c, 'M-15-80Q-10-92 4-94', '#fff', 4); line(c, el(1, -74, 15), 'rgba(255,255,255,.5)', 2);
    if (l > 5) form(c, el(1, -110, 6), '#ff6f7d', '#a82f62', '#ffd0c8', 2);
  },
  wall(c, l) {
    const g = [['#5f9c5c', '#2c5f58', '#b5dc7a'], ['#4c9468', '#235560', '#9fe08c'], ['#3b8a86', '#1f4a68', '#8ff0cc'], ['#7a62b4', '#45307c', '#c9b0ff'], ['#c0508a', '#722a68', '#ffa8c0'], ['#e2a23c', '#a04a3c', '#fff0a0']][l - 1];
    shadow(c, 4, 4, 28, 12); leafBall(c, 9, -5, 14, g); leafBall(c, -10, -6, 14, g); leafBall(c, 0, -16 - l * .7, 14, g);
    line(c, 'M-22-2Q-8-16 2-4T22-8M-14-20Q0-10 14-22', '#6d3a4c', 2.6);
    for (const [x, y, a, b] of [[-16, -12, -5, -8], [-2, -26, 1, -10], [13, -16, 6, -8], [4, -4, 5, -5], [-9, -2, -5, -5]]) fill(c, P(`M${x - 2.6} ${y}L${x + a} ${y + b}L${x + 2.6} ${y}Z`), '#ffe3cf');
    fill(c, el(-6, -17, 3), '#ff8fae'); fill(c, el(-6, -17, 1.2), '#fff2a0'); if (l > 2) fill(c, el(10, -11, 3), '#ffd66e');
  },
};
const scache = {}, SW = 260, SH = 300, OX = 130, OY = 235;
function sprite(t, l) { const k = t + l; if (scache[k]) return scache[k]; const q = document.createElement('canvas'), z = 2; q.width = SW * z; q.height = SH * z; const c = q.getContext('2d'); c.scale(z, z); c.translate(OX, OY); SPR[t](c, l); return scache[k] = q; }
function rubble(c, s) { c.save(); fill(c, el(0, 0, s * 24, s * 12), 'rgba(60,34,52,.45)'); const r = rng(s * 9); for (let i = 0; i < 5 * s; i++) { const q = iso((r() - .5) * s * .7, (r() - .5) * s * .7); form(c, P(`M${q[0] - 7} ${q[1]}l3-7l8 1l3 6z`), ...(r() < .5 ? STONE : WOOD), 2); } c.restore(); }

// live details that sit on top of the cached sprite
function lively(c, o, t) {
  const f = t * 1.7 + o.x;
  if (o.t === 'camp') { const h = 1 + Math.sin(t * 11 + o.x) * .12; glow(c, 2, 8, 70, 'rgba(255,150,60,.5)', .85 + Math.sin(t * 9) * .15); c.save(); c.translate(2, 18); c.scale(1, h); fill(c, 'M-10 0C-14-12-4-16-3-30C5-22 14-14 10 0Q0 6-10 0Z', '#ff7a3c'); fill(c, 'M-6 0C-7-8-1-10 0-19C5-12 8-7 6 0Q0 4-6 0Z', '#ffe27a'); c.restore(); }
  if (o.t === 'well') { const p = f * .5 % 1; c.globalAlpha = 1 - p * p; fill(c, el(-40, -34 + p * 26, 2.6, 3.6), '#a8f2ff'); c.globalAlpha = 1; }
  if (o.t === 'hive') for (let i = 0; i < 5; i++) { const a = t * (1.6 + i * .3) + i * 2, x = Math.cos(a) * (30 + i * 3), y = -62 + Math.sin(a * 1.7) * 20; fill(c, el(x, y, 2.6, 2), '#ffd23e'); fill(c, el(x, y - 2.5, 2, 1.3), 'rgba(255,255,255,.8)'); }
  if (o.t === 'sling') { const a = o.aim || 0, k = o.kick > 0 ? 0 : 12, x = -Math.cos(a) * k, y = -44 - Math.sin(a) * k * .5; line(c, P(`M-22-56L${x} ${y}L22-58`), '#ffe0b0', 2.6); form(c, el(x, y, 5), '#c78a4a', '#7f4a38', '#ffd39a', 2); }
  if (o.t === 'burrow' || o.t === 'hearth') { const n = o.t === 'hearth' ? 3 : 2; if (o.t === 'burrow' && o.l < 2) return; for (let i = 0; i < n; i++) { const p = (t * .22 + i / n) % 1; c.globalAlpha = (1 - p) * .35; fill(c, el((o.t === 'hearth' ? 40 : -39) + Math.sin(p * 5 + i) * 7, (o.t === 'hearth' ? -150 : -76) - p * 50, 5 + p * 10), '#fff1e2'); } c.globalAlpha = 1; }
}

// creatures. drawn around the feet, facing right, about 26px tall
const eye = (c, x, y, r = 2) => { fill(c, el(x, y, r), '#2a1230'); fill(c, el(x + .6, y - .7, r * .38), '#fff'); };
const CRT = {
  hog(c, s, a) { fill(c, el(-4, -1 - s, 3, 2.4), '#7a4a3a'); fill(c, el(5, -1 + s, 3, 2.4), '#7a4a3a');
    form(c, 'M8-4L9-14L4-14L3-22L-3-17L-7-23L-10-15L-16-16L-13-9L-18-5L-12-2Q-2 2 8-4Z', '#7b4a56', '#4d2a48', '#c08a7a', 3); form(c, 'M2-2Q0-14 8-14Q17-12 18-6Q14 0 2-2Z', '#f0c49a', '#c0805e', '#ffe9c8', 2); fill(c, el(18, -6.5, 2.2), '#3a1c38'); eye(c, 11, -8.5);
    form(c, 'M2-13Q2-21 9-20Q15-18 13-13Z', '#ff7a5c', '#b83a5c', '#ffc08a', 2); c.save(); c.translate(10, -3); c.rotate(-.7 + a * 1.6); form(c, 'M0-1.5L13-2.5L16 0L13 2L0 1.5Z', '#e6e0f0', '#9a8fb0', '#fff', 1); c.restore(); },
  frog(c, s, a) { fill(c, el(-6, -1 - s, 5, 2.5), '#3a8a5e'); fill(c, el(6, -1 + s, 5, 2.5), '#3a8a5e'); form(c, 'M-10-3Q-12-18 0-19Q13-18 11-3Q0 2-10-3Z', '#6cc46a', '#2f8068', '#d4f590', 3); fill(c, el(3, -6, 6, 4.5), '#eaf7bc');
    form(c, el(-3, -19, 4.6), '#6cc46a', '#2f8068', '#d4f590', 1.5); form(c, el(7, -19, 4.6), '#6cc46a', '#2f8068', '#d4f590', 1.5); eye(c, -2, -19.5); eye(c, 8, -19.5); line(c, 'M0-12Q6-9 11-13', '#235a50', 1.5);
    form(c, 'M-11-21Q2-33 14-22Q2-18-11-21Z', '#e8a24e', '#aa5b3e', '#ffe09a', 2); c.save(); c.translate(9, -9 - a * 2); line(c, 'M0 0L13-3', '#7a4036', 4); line(c, 'M0-1L13-4', '#d9a25c', 1.6); c.restore(); },
  beetle(c, s, a) { c.translate(a * 5, 0); for (const x of [-9, -1, 7]) line(c, P(`M${x}-4L${x - 3 + s} 1`), '#2a1c48', 2.6); form(c, 'M-16-4Q-16-22 0-22Q13-20 13-4Q0 1-16-4Z', '#3a78c0', '#24408a', '#a0e8ff', 4); line(c, 'M-2-22Q-6-10-3-2', '#1c2c68', 1.8); form(c, el(14, -9, 7, 7), '#4a3a78', '#2c2050', '#9a88d0', 2); form(c, 'M17-14Q26-16 27-26Q33-14 24-8Z', ...BRASS, 2); eye(c, 15, -10, 2.2); },
  badger(c, s, a) { fill(c, el(-7, -1 - s, 6, 3.6), '#3a2a44'); fill(c, el(8, -1 + s, 6, 3.6), '#3a2a44'); form(c, 'M-17-3Q-20-31 0-32Q20-31 18-3Q0 4-17-3Z', '#7f7890', '#4a4260', '#c8c0d4', 5); form(c, 'M-14-15Q0-8 17-15L16-5Q0 0-15-5Z', ...WOOD, 3); fill(c, el(3, -9, 4), '#ffd66e');
    form(c, 'M-6-26Q-4-45 9-45Q23-43 25-30Q16-21-6-26Z', '#f5ece2', '#b8a4b0', '#fff', 3); fill(c, 'M-4-31Q3-43 11-43Q12-34 23-30Q12-28-4-31Z', '#3a2a44'); fill(c, 'M7-45H12L22-33L18-31Z', '#f5ece2'); eye(c, 13, -34, 2.2); fill(c, el(25, -31, 2.8, 2.2), '#2a1230'); fill(c, el(-2, -43, 4), '#3a2a44');
    c.save(); c.translate(15, -15); c.rotate(-.9 + a * 1.8); line(c, 'M-3 0H20', '#7a4036', 4); form(c, 'M16-10H28V9H16Z', ...STONE, 3); c.restore(); },
  mole(c, s, a) { fill(c, el(-4, -1 - s, 4, 2.4), '#e8a08a'); fill(c, el(5, -1 + s, 4, 2.4), '#e8a08a'); form(c, 'M-12-3Q-14-23 0-24Q14-22 13-3Q0 2-12-3Z', '#5b4a78', '#362a54', '#a894c8', 4); form(c, 'M8-16Q18-16 20-11Q16-6 8-8Z', '#f0a894', '#b8606a', '#ffd8c8', 2); line(c, 'M-10-19Q2-23 13-18', '#7a4036', 2); form(c, el(6, -18, 4.4), '#9af0ff', '#3a9ac8', '#fff', 1.5);
    form(c, 'M-11-22Q-2-34 10-23Z', '#ffc23e', '#c8702e', '#fff0a0', 2); c.save(); c.translate(9, -7); c.rotate(-.6 + a * 1.4); line(c, 'M0 0L9 0', '#7a4036', 3.4); form(c, 'M8-5Q18-5 19 0Q18 5 8 5Z', ...STONE, 1.5); c.restore(); },
  moth(c, s, a, t) { const w = Math.sin(t * 18) * .45 + .75; c.save(); c.translate(-2, -14); for (const k of [-1, 1]) { c.save(); c.scale(1, k * w); c.rotate(-.35); form(c, 'M0 0C-8-26-30-28-32-12C-32-2-16 4 0 0Z', ...(k < 0 ? ['#ffa04e', '#c8425c', '#ffe59a'] : ['#e87850', '#a83260', '#ffc88a']), 3); fill(c, el(-20, -13, 4.5), '#5a2450'); fill(c, el(-20, -13, 2), '#ffe59a'); c.restore(); } c.restore();
    glow(c, -8, -12, 20, 'rgba(255,160,60,.7)'); form(c, 'M-15-12Q-8-20 4-18Q12-16 11-11Q4-6-6-8Z', '#fff0d8', '#d0a0a0', '#fff', 2.5); eye(c, 7, -14, 2.4); line(c, 'M7-18Q10-28 17-27M4-18Q4-29 9-32', '#7a3a50', 2); },
};
function creature(c, u, t) { // c is already at the unit's ground point
  const T = U[u.k], m = u.move ? Math.sin(t * 14 + u.ph) : 0, a = u.swing > 0 ? Math.sin(u.swing / .25 * Math.PI) : 0;
  if (u.hid) { const r = rng(3); fill(c, el(0, 0, 13, 6), '#8a5a48'); for (let i = 0; i < 5; i++) fill(c, el(-9 + i * 4.5, -3 - Math.abs(Math.sin(t * 9 + i)) * 5, 3 + r() * 2), i % 2 ? '#b8805c' : '#6d4040'); return; }
  c.save(); const big = T.pop > 4 || T.hero; shadow(c, 0, 0, T.hero ? 28 : big ? 17 : 11, T.hero ? 11 : big ? 7 : 4.5); if (u.h) c.translate(0, -u.h); if (u.ghost) { c.globalAlpha = .5; glow(c, 0, -14, 26, 'rgba(180,160,255,.9)'); }
  if (u.rush > 0) glow(c, 0, -12, 26, 'rgba(255,170,80,.7)'); if (T.fly) c.translate(0, -34 + Math.sin(t * 3 + u.ph) * 4);
  c.scale(u.dir || 1, 1); c.translate(0, -Math.abs(m) * (u.k === 'frog' ? 6 : 2)); c.rotate(m * .04); CRT[u.k](c, m * 2, a, t + u.ph); c.restore();
  if (u.shield > 0) { const r = T.hero ? 48 : big ? 27 : 19, y = -(u.h || 0) - (T.fly ? 46 : r * .8); fill(c, el(0, y, r), 'rgba(150,230,255,.28)'); line(c, el(0, y, r), 'rgba(230,250,255,.85)', 2); }
}

// the sky and the turtle
const CLOUD = 'M-90 0Q-104-24-72-30Q-66-62-28-54Q-6-80 26-58Q58-66 64-34Q100-32 92 0Q0 14-90 0Z';
const stars = Array.from({ length: 70 }, (_, i) => { const r = rng(i + 1); return [r(), r() * .55, r()]; });
function sky(c, w, h, t, cam) {
  c.fillStyle = grad(c, 0, 0, 0, h, '#2b2a6b', '#7a4a94', '#e2748a', '#ffb37c', '#ffd9a0'); c.fillRect(0, 0, w, h);
  for (const [x, y, k] of stars) { c.globalAlpha = (.25 + .5 * Math.abs(Math.sin(t * .6 + k * 9))) * (1 - y * 1.7); fill(c, el(x * w, y * h, 1 + k), '#fff4dc'); } c.globalAlpha = 1;
  const sx = w * .76 - cam.x * .02, sy = h * .3 - cam.y * .02, R = Math.min(w, h) * .11; glow(c, sx, sy, R * 5, 'rgba(255,226,160,.6)'); fill(c, el(sx, sy, R), '#fff0c4');
  // far travellers
  for (const [x, y, k, v] of [[.12, .24, .55, 4], [.62, .13, .34, 2.4]]) { c.save(); c.translate(((x * w + t * v) % (w + 260)) - 60 - cam.x * .04, y * h + Math.sin(t * .4 + k * 9) * 5 - cam.y * .04); c.scale(k, k); c.globalAlpha = .55; fill(c, 'M-70 0Q-58-42 0-44Q58-42 70 0Q84-18 100-12Q108-2 94 6L64 10Q0 22-66 10L-96 24L-82 4Z', '#8a4f92'); fill(c, 'M-14-42Q-32-62-10-74Q8-90 22-70Q36-56 14-42Z', '#a65a96'); c.restore(); } c.globalAlpha = 1;
  [[.1, .62, 1.5, 7, '#f7a596', .5], [.55, .52, 1.1, 5, '#f39a9a', .4], [.85, .7, 1.8, 9, '#ffc09a', .6], [.35, .8, 2.3, 13, '#ffd2ac', .65], [.05, .93, 2.8, 18, '#ffe4c4', .8], [.7, .97, 3, 21, '#ffe9d0', .85]].forEach(([x, y, k, v, col, a]) => {
    const W = w + 640; c.save(); c.translate((((x * w + t * v - cam.x * .015 * v) % W) + W) % W - 320, y * h - cam.y * .012 * v); c.scale(k, k * .8); c.globalAlpha = a; fill(c, CLOUD, col); c.globalAlpha = a * .5; c.translate(-7, -7); c.scale(.85, .85); fill(c, CLOUD, '#fff3de'); c.restore(); }); c.globalAlpha = 1;
}
const CY = N * TH; // centre of the shell in world space
const superE = (a, b, dy = 0, n = 1.35) => { const p = new Path2D(); for (let i = 0; i <= 96; i++) { const q = i / 96 * TAU, C = Math.cos(q), S = Math.sin(q), x = Math.sign(C) * Math.abs(C) ** (2 / n / 1.45) * a, y = Math.sign(S) * Math.abs(S) ** (2 / n / 1.45) * b + dy; i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); return p; };
const land = superE(900, 462), rim = superE(916, 470, 12), under = superE(880, 440, 96), inner = superE(860, 440);
const deco = (() => { const r = rng(77), o = []; for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .9, x = Math.cos(a) * d * 860, y = Math.sin(a) * d * 430; if (Math.abs(x / 880) ** 1.35 + Math.abs(y / 450) ** 1.35 < .92) o.push([x, y, r(), r()]); } return o; })();
let landArt;
function paintLand() { // the meadow is painted once, at high resolution
  const q = document.createElement('canvas'), z = 1.4; q.width = 1880 * z; q.height = 1140 * z; const c = q.getContext('2d'); c.scale(z, z); c.translate(940, 560);
  c.save(); fill(c, under, '#5a2c52'); c.clip(under); fill(c, under, grad(c, -800, 0, 800, 0, '#c9784a', '#a3504e', '#632e5c'));
  for (let i = -9; i <= 9; i++) { const x = i * 98; line(c, P(`M${x} 130Q${x * .99} 330 ${x * .82} 560`), '#54264c', 12); line(c, P(`M${x - 9} 130Q${x * .99 - 9} 330 ${x * .82 - 9} 560`), 'rgba(255,190,120,.35)', 5); } c.restore(); line(c, under, 'rgba(50,20,60,.6)', 5);
  fill(c, rim, '#5d3a5c'); fill(c, land, grad(c, -700, -400, 600, 420, '#a8d982', '#6fbd7c', '#45987c')); c.save(); c.clip(land);
  line(c, land, 'rgba(238,250,170,.6)', 14); for (const [x, y, a, b] of deco) { if (a < .3) fill(c, el(x, y, 34 + b * 70, 14 + b * 26), b < .5 ? 'rgba(200,235,130,.2)' : 'rgba(40,120,110,.13)'); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j) % 2) { const [x, y] = iso(i, j); fill(c, P(`M${x} ${y - CY}l32 16l-32 16l-32-16z`), 'rgba(255,255,190,.075)'); }
  for (const [x, y, a, b] of deco) if (a >= .3) { if (a < .72) tuft(c, x, y, b < .5 ? '#3d8f70' : '#c4e87e'); else if (a < .9) { const k = ['#fff2dc', '#ffb3cd', '#ffd66e', '#c9a8ff'][b * 4 | 0]; for (let i = 0; i < 3; i++) { fill(c, el(x + i * 7 - 7, y + (i % 2) * 5, 3.2, 2.5), k); fill(c, el(x + i * 7 - 7, y + (i % 2) * 5, 1.1), '#e8803c'); } } else if (Math.abs(x) + Math.abs(y) * 2 > 720) form(c, P(`M${x - 13} ${y}q0-14 11-15q14 0 15 14q-12 6-26 1z`), ...STONE, 4); }
  c.restore(); trees(c); return q;
}
function trees(c) { for (const [x, y, k, m] of [[-800, 20, 1, LEAF2], [-742, -74, .8, LEAF], [-700, 92, .75, LEAF], [786, -44, 1, LEAF], [738, 62, .8, LEAF2], [-34, -432, .8, LEAF2], [54, -426, .62, LEAF], [815, 24, .6, LEAF2]]) { c.save(); c.translate(x, y); c.scale(k, k); shadow(c, 10, 2, 34, 12); post(c, 0, 0, 38, 7); leafBall(c, 16, -48, 24, m); leafBall(c, -14, -52, 26, m); leafBall(c, 2, -72, 22, m); c.restore(); } }
function turtle(c, t, still) { // world space, origin at shell centre
  const s = still ? 0 : Math.sin(t * .7), skin = ['#4f8f94', '#2d5a78', '#9ad8b8'];
  const fin = (x, y, r, k, f) => { c.save(); c.translate(x, y); c.rotate(r + s * .07 * f); c.scale(k * f, k); form(c, 'M-40-40C60-90 220-60 330 70C350 110 300 120 250 104C150 80 60 90-30 60Z', ...skin, 22); for (const [a, b, d] of [[90, -10, 20], [150, 14, 17], [205, 42, 14], [120, 34, 12], [60, 24, 15], [255, 74, 10]]) form(c, el(a, b, d, d * .7, .4), '#69aca4', '#3b7488', '#b8ecc4', 4); c.restore(); };
  fin(560, -250, -.25, .8, 1); fin(-560, -250, .25, .8, -1);
  fin(640, 200, .22, 1.1, 1);
  c.save(); c.translate(-690, 250); c.rotate(s * .03); // head
  form(c, 'M150-60C40-60-60-20-130 20C-250 20-300 90-280 150C-262 206-190 226-120 206C-50 190 40 170 170 120Z', ...skin, 22); for (const [a, b, d] of [[20, 20, 26], [-40, 52, 20], [60, 70, 24], [-4, 104, 18], [-120, 52, 16], [-160, 40, 12]]) form(c, el(a, b, d, d * .72), '#69aca4', '#3b7488', '#b8ecc4', 5);
  const bl = !still && t % 5.3 < .16; if (bl) line(c, 'M-226 104Q-206 114-186 104', '#1c2c48', 6); else { fill(c, el(-206, 100, 23, 25), '#fff0c8'); fill(c, el(-210, 103, 15, 18), '#d8782e'); fill(c, el(-211, 104, 8, 13), '#2a1230'); fill(c, el(-216, 95, 5), '#fff'); line(c, 'M-234 82Q-206 62-180 82', '#2d5a78', 7); }
  line(c, 'M-272 156Q-220 184-150 164', '#24485f', 6); fill(c, el(-268, 124, 4, 6), '#24485f'); c.restore();
  if (!landArt) landArt = paintLand(); c.drawImage(landArt, -940, -560, 1880, 1140);
}
const ICON = { amber: '<svg viewBox="0 0 24 24"><path d="M12 2l8 6-2 10-6 4-6-4L4 8z" fill="#f08a24"/><path d="M12 2l8 6-8 3-8-3z" fill="#ffd76a"/><path d="M4 8l8 3v11l-6-4z" fill="#ffb035"/></svg>',
  dew: '<svg viewBox="0 0 24 24"><path d="M12 2c5 7 8 10 8 14a8 7.500 0 0 1-16 0c0-4 3-7 8-14z" fill="#36a8e0"/><path d="M12 2c1 7-5 9-5 14 0 3 2 5 5 7-5 0-8-3-8-7 0-4 3-7 8-14z" fill="#a8f0ff"/></svg>',
  acorn: '<svg viewBox="0 0 24 24"><path d="M5 10h14c0 7-4 9-7 12-3-3-7-5-7-12z" fill="#d98a3a"/><path d="M5 10h5c0 6 0 9 2 12-3-3-7-5-7-12z" fill="#ffc774"/><path d="M3 10c0-5 4-6 8-6l1-3 2 1-1 2c4 0 8 1 8 6z" fill="#7d4436"/></svg>',
  lamp: '<svg viewBox="0 0 24 24"><path d="M8 4h8v2H8zM7 19h10v3H7z" fill="#9a5b3c"/><rect x="5" y="6" width="14" height="13" rx="6" fill="currentColor"/><path d="M12 1v4" stroke="#9a5b3c" stroke-width="2"/></svg>',
  glory: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ff8f9e"/><path d="M12 2v16l-6 3 1-7-5-5 7-1z" fill="#ffd0c8"/></svg>' };
const FLY = (() => { const q = document.createElement('canvas'); q.width = q.height = 52; const c = q.getContext('2d'); glow(c, 26, 26, 26, 'rgba(255,235,140,.7)'); fill(c, el(26, 26, 4), '#fffbd0'); return q; })();
