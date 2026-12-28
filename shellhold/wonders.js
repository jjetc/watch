// Shellhold: dragons, spells, the Storm Wyrm and the magic buildings.
Object.assign(SPR, {
  chime(c, l) {
    plot(c, 2, l); shadow(c, 8, 6, 40, 15); const m = l > 4 ? BRASS : l > 2 ? STONE : WOOD, ice = ['#a8ecff', '#4c9fd8', '#ffffff'];
    post(c, -28, 6, 62, 5, m); post(c, 30, 6, 62, 5, m); form(c, 'M-42-60Q0-92 44-60L40-52Q0-78-38-52Z', ...m, 4);
    glow(c, 0, -34, 46, 'rgba(150,230,255,.6)');
    for (const [x, y, h] of [[-15, -64, 26], [0, -69, 40], [15, -64, 26], ...(l > 3 ? [[-8, -66, 18], [8, -66, 18]] : [])]) { line(c, P(`M${x} ${y}v8`), '#7a5a70', 1.6); form(c, P(`M${x} ${y + 6}L${x + 6} ${y + 14}L${x} ${y + 8 + h}L${x - 6} ${y + 14}Z`), ...ice, 2.5); }
    form(c, el(1, 8, 20, 8), ...ice, 3); if (l > 5) form(c, el(1, -84, 6), ...ice, 2);
  },
  nest(c, l) {
    plot(c, 3, l); shadow(c, 12, 8, 74, 28);
    if (l > 2) for (const [x, y, h] of [[-62, -4, 46], [60, -8, 54], [-34, -26, 60]]) form(c, P(`M${x - 9} ${y}Q${x - 6} ${y - h * .7} ${x + 4} ${y - h}Q${x + 14} ${y - h * .5} ${x + 11} ${y}Z`), ...(l > 4 ? ['#8f7be0', '#4e3d9c', '#e0d4ff'] : STONE), 4);
    form(c, 'M-62-10Q-64 24 0 30Q66 24 64-10Q30-26 0-26Q-34-26-62-10Z', '#a8764a', '#5f3a40', '#dcae72', 9);
    const r = rng(12); for (let i = 0; i < 46; i++) { const a = r() * Math.PI, x = Math.cos(a) * 60, y = -4 + Math.sin(a) * 26; line(c, P(`M${x - 11} ${y + r() * 8 - 4}L${x + 11} ${y + r() * 8 - 4}`), ['#c9965c', '#7d4f42', '#e4bf82'][r() * 3 | 0], 2.4); }
    fill(c, el(0, -10, 50, 17), '#6d4540'); fill(c, el(0, -7, 45, 13), '#f0cf86'); for (let i = 0; i < 16; i++) { const a = r() * TAU; line(c, P(`M${Math.cos(a) * 34} ${-7 + Math.sin(a) * 9}l8-3`), '#d29c50', 2); }
    [['#e0763c', -24], ['#5fb86a', 26], ['#6a5ad0', -4], ['#e0b040', 10]].slice(0, Math.max(1, l - 1)).forEach(([k, x], i) => { const y = i > 1 ? -4 : -12; form(c, el(x, y, 9, 12), k, 'rgba(50,20,70,.45)', '#fff0d0', 3); fill(c, el(x - 2, y - 3, 2), 'rgba(255,255,255,.7)'); fill(c, el(x + 3, y + 4, 1.6), 'rgba(255,255,255,.5)'); });
  },
  cauldron(c, l) {
    plot(c, 2, l); shadow(c, 8, 8, 44, 17); const m = l > 4 ? BRASS : l > 2 ? ['#b9bfe0', '#6d6ca6', '#ffffff'] : ['#7d7596', '#453d68', '#c4bcd8'], g = ['#7ff0d8', '#7ff0d8', '#ff9fd8', '#ffd76a', '#b79cff', '#ffffff'][l - 1];
    for (const x of [-22, 24]) form(c, P(`M${x - 5} 4L${x} 20L${x + 6} 4Z`), ...m, 2); glow(c, 1, -30, 54, g, .55);
    form(c, 'M-34-24Q-42 14 0 16Q44 14 36-24Q0-10-34-24Z', ...m, 8); form(c, el(1, -25, 37, 13), m[2], m[1], '#fff', 3); fill(c, el(1, -24, 30, 9.5), '#3b2a6a'); fill(c, el(1, -23, 27, 8), g); line(c, 'M-16-24Q-2-30 12-24T22-22', '#ffffff', 2.4);
    c.save(); c.translate(1, -6); form(c, 'M6-13A13 13 0 1 0 6 13A10 10 0 1 1 6-13Z', '#ffe08a', '#d08a3c', '#fff', 2); c.restore();
    line(c, 'M20-28L36-62', '#7a4036', 5); line(c, 'M20-29L35-62', '#d08a55', 2); if (l > 3) lantern(c, -38, -4, 4.5);
  },
  snare(c, l) {
    form(c, 'M-24 0Q-22-9-4-12Q18-12 24-1Q22 9 2 12Q-20 10-24 0Z', '#77698c', '#43365f', '#b5a8c8', 3); const g = ['#7ff0d8', '#7ff0d8', '#8fd0ff', '#ff9fd8', '#ffd76a', '#ffffff'][l - 1]; glow(c, 0, 0, 26, g, .5);
    line(c, el(0, 0, 14, 6.5), g, 2); line(c, 'M-8 0L0-5L8 0L0 5ZM0-5V5', g, 1.8);
  },
});

// ---------- dragons ----------
// facing right, centred on the belly; f is the wing beat from -1 to 1
const DPAL = { kettle: ['#e0763c', '#93383c', '#ffc48a', '#ffe2b4'], tansy: ['#63ba6c', '#2a7068', '#c8ee8e', '#fff0c0'], gloam: ['#6d5cd2', '#372a86', '#b8a8ff', '#e4dcff'], tock: ['#dba63e', '#91552e', '#fff0a0', '#f6e6c0'] };
function dragon(c, k, t, a = 0) {
  const [b, s, h, belly] = DPAL[k], f = Math.sin(t * 7), y = f * 2.4, fat = k === 'kettle' ? 1.22 : 1; c.save(); c.translate(0, -y);
  const wing = (back) => { c.save(); c.translate(-3, -9); c.rotate(back ? -.28 : 0); c.scale(back ? .86 : 1, .35 + (f + 1) * .42);
    const w = k === 'tansy' ? 'M0 0C-6-30-28-46-50-44C-44-34-46-28-40-24C-36-18-34-14-28-12C-20-4-10 2 0 0Z' : k === 'tock' ? 'M0 0L-10-38L-24-44L-22-32L-38-36L-32-22L-46-20L-34-10Z' : k === 'gloam' ? 'M0 0C-2-30-20-54-56-52C-44-42-46-36-44-30C-34-32-32-26-32-20C-24-22-20-14-18-10C-10-10-4-4 0 0Z' : 'M0 0C-2-22-16-38-40-38C-32-30-34-24-32-20C-24-22-22-14-20-10C-12-12-4-4 0 0Z';
    form(c, w, back ? s : k === 'tansy' ? '#9ad85e' : k === 'kettle' ? '#f6a65a' : k === 'gloam' ? '#8f7cf0' : '#f0d080', s, back ? b : h, 4);
    line(c, k === 'tansy' ? 'M-2-2Q-22-20-48-43M-14-14L-18-28M-24-22L-36-24' : 'M-2-2Q-12-22-34-38M-2-2Q-16-14-32-20', back ? 'rgba(30,14,60,.4)' : s, 1.8);
    if (k === 'gloam' && !back) for (const [x, q, r] of [[-20, -30, 1.8], [-34, -42, 1.4], [-28, -28, 1.1], [-14, -18, 1.3]]) fill(c, el(x, q, r), '#fff6c8'); c.restore(); };
  wing(true);
  const tw = Math.sin(t * 3) * 5; form(c, P(`M-10-6C-26-2-34 8-50 ${2 + tw}C-54 ${0 + tw}-56 ${-5 + tw}-54 ${-9 + tw}C-42 ${-2 + tw}-32-12-12-16Z`), b, s, h, 3);
  c.save(); c.translate(-53, -5 + tw); if (k === 'tansy') { for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; fill(c, el(Math.cos(q) * 5, Math.sin(q) * 5, 4), '#ff9fc0'); } fill(c, el(0, 0, 3), '#ffd66e'); } else if (k === 'gloam') { glow(c, 0, 0, 16, 'rgba(255,240,170,.8)'); form(c, 'M3-7A7 7 0 1 0 3 7A5.500 5.500 0 1 1 3-7Z', '#ffe9a0', '#d8a860', '#fff', 1.4); } else if (k === 'tock') { form(c, el(0, 0, 6), ...BRASS, 2); line(c, 'M0 0V-4M0 0H3', '#54263a', 1.4); } else form(c, 'M-6 0L2-8L6 1L1 7Z', '#ffd08a', '#c0603a', '#fff', 2); c.restore();
  fill(c, el(-6, 5, 5, 3.4), s); fill(c, el(8, 6, 5, 3.4), s);
  c.save(); c.scale(fat, fat); form(c, 'M-17-6Q-15-20 2-20Q19-19 19-6Q17 7 0 7Q-16 6-17-6Z', b, s, h, 5); form(c, 'M-2 6Q12 6 17-8Q10-14 6-8Q2 0-6 5Z', belly, 'rgba(150,80,90,.5)', '#fff', 2); line(c, 'M3 2L12-1M6-3L15-6', 'rgba(120,60,80,.45)', 1.3); c.restore();
  if (k === 'kettle') { line(c, 'M-20-12Q0-6 22-13', '#ffd08a', 2.4); form(c, 'M-12-23Q-2-34 9-23Q0-19-12-23Z', '#ffc070', '#a8443c', '#fff', 2); form(c, el(-1, -31, 3), ...BRASS, 1); const p = t * .9 % 1; c.globalAlpha *= 1 - p; fill(c, el(-1 + Math.sin(t * 4) * 3, -36 - p * 16, 3 + p * 5), '#fff6ea'); c.globalAlpha = c.globalAlpha / (1 - p || 1); }
  if (k === 'tock') { c.save(); c.translate(-1, -6); c.rotate(t * 1.2); for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillStyle = '#91552e'; c.fillRect(-2, -10, 4, 5); } form(c, el(0, 0, 7), '#fff0c0', '#b8742e', '#fff', 2); fill(c, el(0, 0, 2.4), '#54263a'); c.restore(); }
  // neck and head
  c.save(); c.translate(a * 5, a * 2); form(c, 'M6-14C10-26 12-34 20-38L31-30C24-26 22-16 18-8Z', b, s, h, 3);
  if (k === 'gloam') { form(c, 'M20-42C10-50 14-64 26-66C20-60 22-52 29-46Z', '#ffe9a0', '#d8a860', '#fff', 2); } else if (k === 'tansy') { form(c, 'M18-40Q10-52 16-60Q24-54 24-44Z', '#9ad85e', '#3a8a68', '#e4ffb0', 2); form(c, 'M22-42Q22-54 31-58Q34-50 29-42Z', '#9ad85e', '#3a8a68', '#e4ffb0', 2); } else for (const x of [17, 25]) form(c, P(`M${x} -42L${x - 7} -56L${x + 5} -44Z`), ...(k === 'tock' ? ['#fff0c0', '#b8742e', '#fff'] : ['#ffe2b4', '#c08070', '#fff']), 1.6);
  form(c, 'M13-36Q12-49 25-49Q34-48 38-41Q48-40 49-34Q47-27 36-27Q16-24 13-36Z', b, s, h, 3.5); fill(c, el(45, -37, 1.5), s); line(c, 'M34-30Q41-29 47-32', s, 1.6); form(c, el(28, -40, 5.4, 5.8), '#fff8e4', '#d8c0c0', '#fff', 1); fill(c, el(29.500, -39.500, 3.1, 3.900), k === 'gloam' ? '#54309a' : '#3a1c38'); fill(c, el(30.500, -41.500, 1.2), '#fff');
  if (k === 'tansy') for (const [x, q] of [[15, -46], [21, -50], [27, -50]]) { fill(c, el(x, q, 3.4), '#ff9fc0'); fill(c, el(x, q, 1.3), '#ffd66e'); }
  if (k === 'tock') { line(c, el(28, -40, 7.4, 7.8), '#91552e', 2); line(c, 'M22-36Q16-28 14-20', '#fff0c0', 1.4); }
  c.restore(); wing(false); c.restore();
}
for (const k in DR) CRT[k] = (c, s, a, t) => { c.scale(1.15, 1.15); dragon(c, k, t, a); };
Object.assign(CRT, {
  glim(c, s, a, t) { const w = Math.sin(t * 26); glow(c, -7, -10, 34 + a * 14, 'rgba(190,255,140,.75)'); for (const k of [-1, 1]) { c.save(); c.translate(-1, -18); c.rotate(k * .5 + w * .3); fill(c, el(-3, -9, 4.500, 11), 'rgba(225,250,255,.75)'); c.restore(); }
    form(c, 'M-2-16Q-16-18-17-8Q-14 0-3-6Z', '#e8ff8a', '#7cc64a', '#fff', 2.5); form(c, el(1, -12, 7, 6.500), '#6b4a7c', '#3c2856', '#b094c4', 2); form(c, el(9, -15, 6.500), '#8a6298', '#4c3168', '#c8a8d4', 2); eye(c, 11, -15.500, 2.2); line(c, 'M9-21Q10-28 15-29M6-21Q4-28 8-31', '#3c2856', 1.6); form(c, 'M3-20Q9-27 15-20Z', '#ffd66e', '#d07a3c', '#fff', 1.4); },
  heron(c, s, a) { line(c, P(`M-3-20L${-5 - s * 2} 0h5M4-20L${5 + s * 2} 0h5`), '#e08a4c', 2.6); form(c, 'M-18-22Q-10-36 4-33Q14-30 10-20Q0-14-18-22Z', '#8fb4d8', '#4a6699', '#e4f2ff', 3); form(c, 'M-20-20Q-8-30 4-26Q0-18-20-20Z', '#5c7fb8', '#34508a', '#a8c8f0', 2); form(c, 'M4-28C12-34 4-44 10-52L16-48C12-42 18-32 10-24Z', '#c4daf0', '#7090bc', '#fff', 2); form(c, el(14, -53, 6, 5), '#e4f0fc', '#90aacc', '#fff', 1.6); form(c, 'M18-55L34-50L18-50Z', '#ffb04c', '#c8683a', '#fff0b0', 1.4); eye(c, 15, -54, 1.8); line(c, 'M10-57Q0-60-6-56', '#34508a', 2.6);
    c.save(); c.translate(8 + a * 10, -26); c.rotate(-.12); line(c, 'M-20 0H20', '#7a4036', 3); form(c, 'M18-4L30 0L18 4Z', ...STONE, 1.4); c.restore(); },
});

// a dragon at home: curled up asleep in its nest, or circling above it in a fight
function nestDragon(c, k, t, fight) {
  if (fight) { c.save(); const a = t * .9; shadow(c, Math.cos(a) * 34, 4, 22, 8); c.translate(Math.cos(a) * 34, -78 + Math.sin(a) * 12); c.scale(Math.sin(a) > 0 ? -1.05 : 1.05, 1.05); dragon(c, k, t); c.restore(); return; }
  const [b, s, h, belly] = DPAL[k], q = Math.sin(t * 1.6) * 1.6; c.save(); c.translate(0, -14); form(c, P(`M-38 0C-44-22-18-${32 + q} 6-${30 + q}C36-28 46-8 34 6C16 16-28 14-38 0Z`), b, s, h, 7);
  form(c, P(`M-30-${12 + q}C-26-${40 + q} 4-${46 + q} 20-${26 + q}C6-24-14-20-30-${12 + q}Z`), k === 'tansy' ? '#9ad85e' : h, s, '#fff', 4); form(c, 'M10-6Q14-22 32-20Q48-18 52-6Q48 4 30 4Q12 6 10-6Z', b, s, h, 4); line(c, 'M26-9Q31-5 36-9', '#3a1c38', 2.4); fill(c, el(48, -9, 1.4), s);
  for (const x of [20, 28]) form(c, P(`M${x} -19L${x - 9} -30L${x + 5} -21Z`), belly, s, '#fff', 1.4); form(c, 'M-36 2C-30 18 16 18 40 9C20 24-32 26-44 6Z', b, s, h, 3); c.restore();
  const p = t * .35 % 1; c.globalAlpha = 1 - p; c.font = `800 ${12 + p * 8}px Grandstander,sans-serif`; c.fillStyle = '#fff6e0'; c.fillText('z', 52 + p * 14, -32 - p * 26); c.globalAlpha = 1;
}
// the Storm Wyrm, coiled around the middle of its shell
function wyrmArt(c, o, t) {
  const m = ['#3f6f9c', '#23305f', '#8fe0e8'], mad = o.hp < o.max / 2, k = o.kick > 0 ? 1 : 0, br = Math.sin(t * 1.5) * 3; shadow(c, 16, 10, 150, 62); glow(c, 0, -60, 190, mad ? 'rgba(255,110,150,.4)' : 'rgba(120,220,255,.35)');
  const coil = (x, y, w, h, th) => { form(c, P(`M${x - w} ${y}C${x - w} ${y - h} ${x + w} ${y - h} ${x + w} ${y}C${x + w} ${y + h * .8} ${x - w} ${y + h * .8} ${x - w} ${y}Z`), ...m, th); for (let i = 0; i < 9; i++) { const a = .25 + i / 8 * (Math.PI - .5), X = x + Math.cos(a) * w * .84, Y = y + Math.sin(a) * h * .5; line(c, P(`M${X - 9} ${Y - 9}Q${X} ${Y + 5} ${X + 9} ${Y - 9}`), 'rgba(160,235,240,.5)', 2.4); } };
  form(c, 'M96 10C140 20 160-6 150-34C176-14 172 34 112 36Z', ...m, 6); coil(0, 6, 122, 64, 14); coil(-4, -26 - br * .3, 92, 50, 12); 
  for (const d of [-1, 1]) { c.save(); c.translate(d * 34, -62); c.scale(d, 1 + Math.sin(t * 1.5 + 1) * .05 + k * .15); form(c, 'M0 0C10-60 60-96 128-92C112-78 118-64 108-54C94-62 86-48 84-36C70-44 60-30 56-18C36-24 18-10 0 0Z', '#58529c', '#2c2560', '#a8a0f0', 7); line(c, 'M4-4C30-44 70-76 120-90M8-6C36-30 66-46 106-54M8-4C28-16 44-22 82-37', '#2c2560', 3.4); c.restore(); }
  coil(0, -54 - br * .6, 58, 36, 10);
  c.save(); c.translate(0, -br + k * 6); form(c, 'M-26-62C-34-104-22-128-4-146L34-132C22-112 26-88 30-62Z', ...m, 8); form(c, 'M-2-66C-6-98 4-116 20-132L33-128C22-110 24-88 28-66Z', '#d8f0e4', '#7fa8b8', '#fff', 4); for (let i = 0; i < 5; i++) line(c, P(`M${2 + i * 2.6} ${-76 - i * 12}h${20 - i}`), 'rgba(60,90,130,.45)', 2);
  form(c, 'M-12-160C-40-176-42-206-26-222C-24-200-8-186 8-176Z', '#ffe9b0', '#c08a5c', '#fff', 4); form(c, 'M14-168C2-192 10-216 30-226C24-206 32-192 38-172Z', '#ffe9b0', '#c08a5c', '#fff', 4);
  form(c, 'M-24-146C-24-174 6-184 30-174C44-168 58-160 78-154C92-148 90-134 74-132C50-128 34-122 14-122C-8-124-24-130-24-146Z', ...m, 7); form(c, P(`M10-126C34-124 52-130 72-${132 - k * 4}C66-${120 - k * 12} 38-${112 - k * 10} 14-118Z`), '#2f4f80', '#1c2650', '#6fa8c8', 3);
  for (const x of [44, 56, 68]) fill(c, P(`M${x} -132l3 8l4-8z`), '#fff6e0'); fill(c, el(78, -147, 2.6), '#23305f'); glow(c, 26, -154, 30, mad ? 'rgba(255,90,120,.9)' : 'rgba(255,240,130,.9)'); form(c, 'M12-154Q26-170 40-154Q26-146 12-154Z', mad ? '#ff6f8a' : '#ffe86a', '#d07a3c', '#fff', 2); fill(c, el(27, -155, 2.4, 6.500), '#2a1230'); line(c, 'M8-164Q26-174 44-160', '#23305f', 5);
  for (const [x, y] of [[-22, -138], [-30, -112], [-30, -88]]) form(c, P(`M${x} ${y}l-20-10l14 24z`), '#a8a0f0', '#58529c', '#fff', 2); c.restore();
  if (t % 1.7 < .22 || k) line(c, P(`M${-60 + Math.sin(t * 40) * 30}-120l16 22l-14 4l22 30M${70 + Math.cos(t * 37) * 20}-70l-10 20l12 2l-14 26`), '#fff8b0', 3.4);
}

// ---------- spell pictures and effects ----------
const SPICON = {
  rain: '<path d="M12 34q-10-2-7-12 3-8 12-6 3-13 17-12 12 1 14 12 12-1 12 10 0 8-9 8z" fill="#bdefff"/><path d="M20 40l-3 10M32 40l-3 13M44 40l-3 10" stroke="#62d0f5" stroke-width="4" stroke-linecap="round"/>',
  clap: '<path d="M12 34q-10-2-7-12 3-8 12-6 3-13 17-12 12 1 14 12 12-1 12 10 0 8-9 8z" fill="#cdbdf0"/><path d="M34 30L22 46h9l-4 12 16-18h-9l6-10z" fill="#ffd66e"/>',
  bubble: '<circle cx="32" cy="29" r="23" fill="#7fdcff" fill-opacity=".45" stroke="#d8f8ff" stroke-width="4"/><path d="M18 24q4-10 14-11" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="46" cy="42" r="3" fill="#fff"/>',
  gale: '<path d="M8 22h30q10 0 9-9-2-8-10-6M8 32h44q8 1 8 9-2 9-11 6M8 42h22q8 1 7 8-2 6-9 4" stroke="#c8ffe4" stroke-width="5" stroke-linecap="round" fill="none"/>',
  echo: '<path d="M22 50V24q0-14 12-14t12 14v26l-6-5-6 5-6-5z" fill="#fff" fill-opacity=".9"/><path d="M8 46V26q0-12 10-14-3 6-3 14v24z" fill="#b7a4ff" fill-opacity=".8"/><circle cx="31" cy="25" r="3" fill="#4a2a70"/><circle cx="40" cy="25" r="3" fill="#4a2a70"/>',
  charm: '<path d="M32 52C6 34 8 10 22 10q8 0 10 8 2-8 10-8c14 0 16 24-10 42z" fill="#ff8fc0"/><path d="M20 18q-6 4-3 12" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>',
  star: '<path d="M6 8l24 20M14 4l20 18M4 18l20 16" stroke="#ff9a5c" stroke-width="4" stroke-linecap="round"/><path d="M42 20l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#ffe27a"/>',
};
const spIcon = (k, w = 64, h = 40) => `<svg viewBox="0 0 64 58" style="width:${w}px;height:${h}px;display:block;margin:0 auto">${SPICON[k]}</svg>`;
const BOOM = { spines: '#ffd9b0', scald: '#fff1e2', bloom: '#ff9fc8', sleep: '#b8a8ff', rewind: '#ffe08a', frost: '#a8ecff', rune: '#7ff0d8', roar: '#ffb37c', mend: '#c8ff9a', wing: '#a8e8ff', zap: '#fff6a0' };
function boom(c, e, x, y, p) { // one ring and a scatter of bits, shaped by kind
  const col = BOOM[e.k], R = e.r * 45 * (e.k === 'zap' ? 1 : .3 + p * .7), r = rng((e.x * 91 + e.y * 7) | 0); c.save(); c.globalAlpha = 1 - p;
  fill(c, el(x, y, R, R / 2), col + '33'); line(c, el(x, y, R, R / 2), col, 5 * (1 - p) + 1); const n = Math.min(26, 6 + e.r * 5 | 0);
  if (e.k === 'zap') { line(c, P(`M${x + 20} ${y - 380}l-34 130l26 10l-30 120l22 8L${x} ${y}`), '#fff8b8', 8 * (1 - p) + 2); glow(c, x, y, 80, 'rgba(255,245,150,.9)'); }
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r(), d = R * (.5 + r() * .5), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d / 2 - Math.sin(p * 3.1) * 26 * r();
    if (e.k === 'spines') line(c, P(`M${X} ${Y - 10}l${Math.cos(a) * 11} ${Math.sin(a) * 7}`), '#8a5560', 3); else if (e.k === 'bloom') { for (let j = 0; j < 5; j++) fill(c, el(X + Math.cos(j * 1.26) * 4, Y + Math.sin(j * 1.26) * 4, 3), i % 2 ? '#ff9fc8' : '#fff0f4'); fill(c, el(X, Y, 2), '#ffd66e'); } else if (e.k === 'scald') fill(c, el(X, Y - p * 34, 9 + p * 16), i % 3 ? '#fff6ec' : '#ffcfa0');
    else if (e.k === 'sleep') { c.font = `800 ${14 + r() * 12}px Grandstander,sans-serif`; c.fillStyle = '#e8e0ff'; c.fillText('z', X, Y - p * 40); } else if (e.k === 'mend') { c.fillStyle = '#d8ffb0'; c.fillRect(X - 1.5, Y - 24 - p * 20, 3, 9); c.fillRect(X - 4.5, Y - 21 - p * 20, 9, 3); } else if (e.k === 'frost') { c.save(); c.translate(X, Y - 8); c.rotate(a); line(c, 'M-5 0H5M0-5V5M-3-3L3 3M3-3L-3 3', '#e8fbff', 1.6); c.restore(); } else fill(c, el(X, Y - 8, 3), col); }
  if (e.k === 'rewind') { c.save(); c.translate(x, y - 40); c.scale(.4 + e.r * .2, .4 + e.r * .2); line(c, el(0, 0, 24), '#ffe08a', 4); c.rotate(-p * 12); line(c, 'M0 0V-17', '#fff', 4); c.rotate(p * 8); line(c, 'M0 0H11', '#fff', 4); c.restore(); }
  c.restore();
}
function spellFx(c, w, x, y, t) { const p = w.t / w.d; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 2);
  if (w.k === 'bubble') { fill(c, el(x, y - 24, 122 * Math.min(1, p * 4), 78 * Math.min(1, p * 4)), 'rgba(150,230,255,.3)'); line(c, el(x, y - 24, 122 * Math.min(1, p * 4), 78 * Math.min(1, p * 4)), '#e8fbff', 4); }
  if (w.k === 'gale') for (let i = 0; i < 7; i++) { const a = t * 9 + i * .9, q = 40 + i * 12; line(c, P(`M${x + Math.cos(a) * q} ${y - i * 14 + Math.sin(a) * q * .4}Q${x + Math.cos(a + .7) * q * 1.2} ${y - i * 14 + Math.sin(a + .7) * q * .5} ${x + Math.cos(a + 1.4) * q} ${y - i * 14 + Math.sin(a + 1.4) * q * .4}`), i % 2 ? '#c8ffe4' : '#ffffff', 5); }
  if (w.k === 'echo') for (let i = 0; i < 3; i++) { const q = (p + i * .2) * 110; line(c, el(x, y, q, q / 2), '#cbbcff', 5 * (1 - p)); }
  if (w.k === 'charm') for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t; c.save(); c.translate(x + Math.cos(a) * 50 * p, y - 40 - p * 50 + Math.sin(a) * 26); c.scale(.35, .35); fill(c, 'M0 20C-26 2-24-22-10-22q8 0 10 8q2-8 10-8C24-22 26 2 0 20Z', '#ff8fc0'); c.restore(); }
  if (w.k === 'star') { const q = Math.min(1, w.t / 1.1), X = x - 260 * (1 - q), Y = y - 520 * (1 - q); c.globalAlpha = q < 1 ? 1 : (1 - p) * 2; line(c, el(x, y, 117, 58), 'rgba(255,226,122,.8)', 4); if (q < 1) { glow(c, X, Y, 90, 'rgba(255,200,90,.9)'); line(c, P(`M${X - 90} ${Y - 180}L${X} ${Y}`), 'rgba(255,170,90,.7)', 20); line(c, P(`M${X - 60} ${Y - 120}L${X} ${Y}`), '#fff3b0', 9); c.translate(X, Y); c.rotate(t * 8); form(c, 'M0-26L8-9L26-7L13 6L17 24L0 15L-17 24L-13 6L-26-7L-8-9Z', '#ffe27a', '#e8803c', '#fff', 5); } }
  c.restore(); }
