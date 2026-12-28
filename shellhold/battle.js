// Shellhold battle engine. No drawing here, so it can also run without a browser.
function newBattle(town, opt = {}) {
  const f = { time: opt.time || RAID_TIME, bs: [], us: [], shots: [], fx: [], snd: [], weather: [], ver: 0, fields: {}, occ: new Array(N * N).fill(null),
    pct: 0, hearth: false, got: { amber: 0, dew: 0 }, loot: opt.loot || { amber: 0, dew: 0 }, uid: 1, t: 0 };
  for (const o of town) {
    const s = B[o.t].s, hp = hpOf(o.t, o.l), b = { ...o, s, hp, max: hp, cx: o.x + s / 2, cy: o.y + s / 2, cd: Math.random(), ramp: 0, stun: 0, aim: 0 };
    f.bs.push(b);
    for (let j = o.y; j < o.y + s; j++) for (let i = o.x; i < o.x + s; i++) f.occ[j * N + i] = b;
  }
  f.count = f.bs.filter(b => b.t !== 'wall').length;
  const w = { tap: [1, 0], well: [0, 1], store: [2, 2], hearth: [2, 2] }; let A = 0, D = 0;
  for (const b of f.bs) if (w[b.t]) { A += w[b.t][0]; D += w[b.t][1]; }
  for (const b of f.bs) { const q = w[b.t] || [0, 0]; b.loot = [A ? f.loot.amber * q[0] / A : 0, D ? f.loot.dew * q[1] / D : 0]; }
  return f;
}
const rectDist = (b, x, y) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.s), Math.max(b.y - y, 0, y - b.y - b.s));
function canDrop(f, x, y) {
  if (x < 0 || y < 0 || x >= N || y >= N) return false;
  return !f.bs.some(b => b.hp > 0 && rectDist(b, x, y) < 1);
}
function drop(f, k, l, x, y) {
  const hp = unitHp(k, l);
  const u = { id: f.uid++, k, l, x, y, hp, max: hp, cd: .3, slow: 0, tgt: null, dir: 1, ph: Math.random() * 6, hid: false, ox: (Math.random() - .5) * .5, oy: (Math.random() - .5) * .5 };
  f.us.push(u); return u;
}
// cheapest way to a target from every tile; brambles and buildings can be broken, at a price
function field(f, b, dig) {
  const key = b.id + (dig ? 'd' : ''); let q = f.fields[key];
  if (q && q.ver === f.ver) return q.nx;
  const d = new Float32Array(N * N).fill(1e9), nx = new Int16Array(N * N).fill(-1), buckets = [];
  const push = (c, v) => { d[c] = v; (buckets[v] || (buckets[v] = [])).push(c); };
  const solid = c => { const o = f.occ[c]; return o && !(dig && o.t === 'wall'); };
  for (let j = b.y; j < b.y + b.s; j++) for (let i = b.x; i < b.x + b.s; i++) push(j * N + i, 0);
  for (let v = 0; v < buckets.length; v++) for (const c of buckets[v] || []) {
    if (d[c] !== v) continue;
    const o = f.occ[c], into = o === b ? 10 : solid(c) ? (o.t === 'wall' ? 70 : 130) : 10, x = c % N, y = c / N | 0;
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
      if (dx && dy && (solid(y * N + X) || solid(Y * N + x) || solid(c))) continue;
      const n = Y * N + X, w = v + into + (dx && dy ? 4 : 0);
      if (w < d[n]) { nx[n] = c; push(n, w); }
    }
  }
  f.fields[key] = { ver: f.ver, nx }; return nx;
}
function hurtB(f, b, dmg) {
  if (b.hp <= 0) return; b.hp -= dmg; b.hit = .12;
  if (b.hp > 0) return;
  b.hp = 0; f.ver++;
  for (let j = b.y; j < b.y + b.s; j++) for (let i = b.x; i < b.x + b.s; i++) f.occ[j * N + i] = null;
  f.got.amber += b.loot[0]; f.got.dew += b.loot[1];
  f.fx.push({ k: 'break', x: b.cx, y: b.cy, s: b.s, t: 0, d: .7 });
  if (b.t !== 'wall') { f.snd.push('break'); f.pct = Math.round(100 * f.bs.filter(q => q.t !== 'wall' && q.hp <= 0).length / f.count); }
  if (b.t === 'hearth') { f.hearth = true; f.snd.push('hearth'); }
}
function hurtU(f, u, dmg) { if (u.hp <= 0) return; u.hp -= dmg; if (u.hp <= 0) { u.hp = 0; f.fx.push({ k: 'puff', x: u.x, y: u.y, t: 0, d: .5 }); f.snd.push('pop'); } }
const lamps = f => (f.pct >= 50) + f.hearth + (f.pct >= 100);
const LOOTY = { tap: 1, well: 1, store: 1 };
function seek(f, u) {
  const want = U[u.k].want; let best = null, bd = 1e9, pref = null, pd = 1e9;
  for (const b of f.bs) { if (b.hp <= 0) continue; const d = rectDist(b, u.x, u.y);
    if (b.t !== 'wall' && d < bd) { bd = d; best = b; }
    if (want && (want === 'wall' ? b.t === 'wall' : want === 'def' ? B[b.t].kind === 'def' : LOOTY[b.t]) && d < pd) { pd = d; pref = b; } }
  // a beetle ignores hedges that are farther away than the town itself
  return want === 'wall' && pref && best && pd > bd + 4 ? best : pref || best;
}
function callWeather(f, k, x, y) {
  f.weather.push({ k, x, y, t: 0, d: k === 'rain' ? 6 : .8 }); f.snd.push(k);
  if (k === 'clap') for (const b of f.bs) if (b.hp > 0 && rectDist(b, x, y) < 2.4) { b.stun = 5; hurtB(f, b, b.t === 'wall' ? 0 : 60 + b.max * .12); }
}
function step(f, dt) {
  f.time -= dt; f.t += dt;
  for (const w of f.weather) { w.t += dt; if (w.k === 'rain') for (const u of f.us) if (u.hp > 0 && Math.hypot(u.x - w.x, u.y - w.y) < 2.6) u.hp = Math.min(u.max, u.hp + u.max * .1 * dt); }
  f.weather = f.weather.filter(w => w.t < w.d);
  for (const u of f.us) {
    if (u.hp <= 0) continue; const T = U[u.k];
    u.cd -= dt; u.slow -= dt; u.hid = false; u.move = false;
    if (!u.tgt || u.tgt.hp <= 0) { u.tgt = seek(f, u); if (!u.tgt) continue; }
    let b = u.tgt, hit = null;
    if (rectDist(b, u.x, u.y) <= T.range) hit = b;
    else {
      let gx = b.cx, gy = b.cy;
      if (!T.fly) {
        const c = Math.min(N - 1, u.y | 0) * N + Math.min(N - 1, u.x | 0), n = field(f, b, T.dig)[c];
        if (n >= 0) { const o = f.occ[n]; gx = n % N + .5 + u.ox * .6; gy = (n / N | 0) + .5 + u.oy * .6;
          if (o && o !== b && !(T.dig && o.t === 'wall') && rectDist(o, u.x, u.y) <= Math.max(T.range, .55)) hit = o; }
      }
      if (!hit) { const d = Math.hypot(gx - u.x, gy - u.y) || 1, s = Math.min(d, T.spd * (u.slow > 0 ? .6 : 1) * dt);
        u.x += (gx - u.x) / d * s; u.y += (gy - u.y) / d * s; u.move = true; u.hid = !!T.dig; const sx = gx - u.x - gy + u.y; if (Math.abs(sx) > .05) u.dir = sx < 0 ? -1 : 1; }
    }
    if (hit) {
      const sx = hit.cx - u.x - hit.cy + u.y; if (Math.abs(sx) > .1) u.dir = sx < 0 ? -1 : 1;
      if (u.cd <= 0) {
        u.cd = 1; u.swing = .25; const dmg = unitDps(u.k, u.l) * (u.k === 'beetle' && hit.t === 'wall' ? 12 : 1);
        if (T.splash) { for (const q of f.bs) if (q.hp > 0 && rectDist(q, hit.cx, hit.cy) < T.splash) hurtB(f, q, q === hit ? dmg : dmg * .5); f.fx.push({ k: 'ember', x: hit.cx, y: hit.cy, t: 0, d: .5 }); f.snd.push('thud'); }
        else if (T.range > 1) { f.shots.push({ k: 'pebble', x: u.x, y: u.y, b: hit, dmg, sp: 9, t: 0, z: 14 }); f.snd.push('spit'); }
        else { hurtB(f, hit, dmg); f.snd.push('hit'); }
      }
    }
    if (u.swing > 0) u.swing -= dt;
  }
  for (const b of f.bs) {
    if (b.hit > 0) b.hit -= dt; if (b.hp <= 0) continue; const T = B[b.t]; if (T.kind !== 'def') continue;
    if (b.stun > 0) { b.stun -= dt; b.beam = null; b.ramp = 0; continue; }
    b.cd -= dt; if (b.kick > 0) b.kick -= dt;
    const ok = u => { if (!u || u.hp <= 0 || u.hid || (U[u.k].fly && !T.air)) return false; const d = Math.hypot(u.x - b.cx, u.y - b.cy); return d <= T.range + 1 && d >= (T.min || 0); };
    if (!ok(b.u)) { b.u = null; b.ramp = 0; let bd = 1e9; for (const u of f.us) if (ok(u)) { const d = Math.hypot(u.x - b.cx, u.y - b.cy); if (d < bd) { bd = d; b.u = u; } } }
    b.beam = null; if (!b.u) continue;
    b.aim = Math.atan2((b.u.x + b.u.y - b.cx - b.cy) * 16, (b.u.x - b.u.y - b.cx + b.cy) * 32);
    if (b.t === 'lens') { b.beam = b.u; b.ramp = Math.min(1, b.ramp + dt / 4); }
    if (b.cd > 0) continue; b.cd = T.rate; b.kick = .2; const dmg = T.dmg * 1.55 * mul(b.l), u = b.u;
    if (b.t === 'sling') { f.shots.push({ k: 'seed', x: b.cx, y: b.cy, u, dmg, sp: 11, t: 0, z: 46 }); f.snd.push('flick'); }
    if (b.t === 'hive') { hurtU(f, u, dmg); u.slow = .7; f.shots.push({ k: 'bee', x: b.cx, y: b.cy, u, dmg: 0, sp: 9, t: 0, z: 50 }); }
    if (b.t === 'gourd') { const d = Math.hypot(u.x - b.cx, u.y - b.cy); f.shots.push({ k: 'gourd', x: b.cx, y: b.cy, sx: b.cx, sy: b.cy, ex: u.x, ey: u.y, dmg, t: 0, d: .5 + d * .1, z: 40, sp: T.splash }); f.snd.push('lob'); }
    if (b.t === 'lens') hurtU(f, u, dmg * (1 + b.ramp * 6));
  }
  for (const s of f.shots) {
    s.t += dt;
    if (s.k === 'gourd') { const p = Math.min(1, s.t / s.d); s.x = s.sx + (s.ex - s.sx) * p; s.y = s.sy + (s.ey - s.sy) * p; s.h = Math.sin(p * Math.PI) * 110 + 40 * (1 - p);
      if (p >= 1) { s.dead = 1; f.fx.push({ k: 'burst', x: s.ex, y: s.ey, t: 0, d: .5 }); f.snd.push('thud'); for (const u of f.us) if (u.hp > 0 && !u.hid && !U[u.k].fly && Math.hypot(u.x - s.ex, u.y - s.ey) < s.sp) hurtU(f, u, s.dmg); } continue; }
    const tx = s.u ? s.u.x : s.b.cx, ty = s.u ? s.u.y : s.b.cy, d = Math.hypot(tx - s.x, ty - s.y), m = s.sp * dt;
    s.h = 14 + (s.z - 14) * Math.min(1, d / 5);
    if (d <= m + .1) { s.dead = 1; if (s.dmg) s.u ? hurtU(f, s.u, s.dmg) : hurtB(f, s.b, s.dmg); } else { s.x += (tx - s.x) / d * m; s.y += (ty - s.y) / d * m; }
  }
  f.shots = f.shots.filter(s => !s.dead);
  for (const e of f.fx) e.t += dt; f.fx = f.fx.filter(e => e.t < e.d);
}
// raiders sent at your own town in Stand guard
function guardWave(h, n, r) {
  let pop = [7, 15, 34, 66, 100, 122][h - 1] * (1 + Math.min(n, 12) * .06), t = 1.5; const out = [], a0 = r() * 4 | 0;
  const pool = UK.filter(k => U[k].at <= Math.max(1, h));
  while (pop > 0) { const k = pool[r() * pool.length | 0], m = Math.max(1, Math.round((3 + r() * 5) / U[k].pop)), side = (a0 + (r() < .3 ? 1 : 0)) % 4, p = 4 + r() * 16;
    for (let i = 0; i < m && pop > 0; i++) { const q = p + (r() - .5) * 4, e = .4 + r(); out.push({ k, t: t + i * .25, x: side === 0 ? e : side === 2 ? N - e : q, y: side === 1 ? e : side === 3 ? N - e : q }); pop -= U[k].pop; }
    t += 2 + r() * 4; }
  return out.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { newBattle, drop, canDrop, step, lamps, guardWave, callWeather };
