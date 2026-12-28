// Shellhold battle engine. No drawing here, so it can also run without a browser.
function newBattle(town, opt = {}) {
  const mod = { spd: 1, range: 0, loot: 1, def: 1, charge: 1, wall: 1, ...opt.mod };
  const f = { mod, tricks: opt.tricks || {}, mag: opt.mag || 1, traps: [], zones: [], dead: [], time: opt.time || RAID_TIME, bs: [], us: [], shots: [], fx: [], snd: [], weather: [], ver: 0, fields: {}, occ: new Array(N * N).fill(null),
    pct: 0, hearth: false, got: { amber: 0, dew: 0 }, loot: opt.loot || { amber: 0, dew: 0 }, uid: 1, t: 0 };
  for (const o of town) {
    const s = B[o.t].s;
    if (B[o.t].trap) { f.traps.push({ ...o, s, cx: o.x + .5, cy: o.y + .5, gone: 0 }); continue; }
    const max = Math.round((o.max || hpOf(o.t, o.l)) * (o.t === 'wall' ? mod.wall : 1)), b = { ...o, s, hp: o.hp || max, max, cx: o.x + s / 2, cy: o.y + s / 2, cd: Math.random(), ramp: 0, stun: 0, aim: 0 };
    f.bs.push(b);
    for (let j = o.y; j < o.y + s; j++) for (let i = o.x; i < o.x + s; i++) f.occ[j * N + i] = b;
  }
  for (const q of f.bs) if (q.t === 'wyrm') q.pow = opt.pow || 1;
  f.count = f.bs.filter(b => b.t !== 'wall').length;
  const w = { tap: [1, 0], well: [0, 1], store: [2, 2], hearth: [2, 2], wyrm: [0, 0] }; let A = 0, D = 0;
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
  const hp = Math.round(unitHp(k, l) * (U[k].hero ? f.dmul || 1 : 1));
  const u = { id: f.uid++, k, l, x, y, hp, max: hp, cd: .3, slow: 0, tgt: null, dir: 1, ph: Math.random() * 6, hid: false, charge: U[k].hero ? .35 : 0, n: 0, shield: 0, rush: 0, tough: 0, h: 0, ox: (Math.random() - .5) * .5, oy: (Math.random() - .5) * .5 };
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
  if (b.hp <= 0) return; b.hp -= dmg * (b.mark > 0 ? 1.33 : 1); if (dmg > 1) b.hit = .12;
  if (b.hp > 0) return;
  b.hp = 0; f.ver++;
  for (let j = b.y; j < b.y + b.s; j++) for (let i = b.x; i < b.x + b.s; i++) f.occ[j * N + i] = null;
  f.got.amber += b.loot[0]; f.got.dew += b.loot[1];
  f.fx.push({ k: 'break', x: b.cx, y: b.cy, s: b.s, t: 0, d: .7 });
  if (b.t !== 'wall') { f.snd.push('break'); f.pct = Math.round(100 * f.bs.filter(q => q.t !== 'wall' && q.hp <= 0).length / f.count); }
  if (b.t === 'hearth') { f.hearth = true; f.snd.push('hearth'); }
}
const fxAt = (f, k, x, y, d = .8, r = 2) => f.fx.push({ k, x, y, t: 0, d, r });
const daze = (b, s) => { b.stun = Math.max(b.stun, b.t === 'wyrm' ? Math.min(1.5, s) : s); };
function blast(f, x, y, r, dmg, wall = 1) { for (const q of f.bs) if (q.hp > 0 && rectDist(q, x, y) < r) hurtB(f, q, q.t === 'wall' ? dmg * wall : dmg); }
function hurtU(f, u, dmg) {
  if (u.hp <= 0 || u.shield > 0) return;
  u.hp -= dmg * (u.tough > 0 ? .5 : 1);
  if (u.hp > 0) {
    if (u.k === 'badger' && f.tricks.badger && !u.roared && u.hp < u.max / 2) { u.roared = 1; u.tough = 6; for (const q of f.us) if (q.hp > 0 && Math.hypot(q.x - u.x, q.y - u.y) < 3.2) q.rush = 6; fxAt(f, 'roar', u.x, u.y, .8, 3.2); f.snd.push('roar'); }
    return;
  }
  u.hp = 0; f.fx.push({ k: 'puff', x: u.x, y: u.y, t: 0, d: .5 }); f.snd.push('pop');
  if (!u.ghost && !u.hero) f.dead.push({ k: u.k, l: u.l, x: u.x, y: u.y, at: f.t });
  if (u.k === 'hog' && f.tricks.hog) { blast(f, u.x, u.y, 1.7, unitDps('hog', u.l) * 3.2); fxAt(f, 'spines', u.x, u.y, .5, 1.7); }
}
// nearest open tile, so nobody lands inside a building
function landing(f, x, y) { let best = [x, y], bd = 1e9; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!f.occ[j * N + i]) { const d = Math.hypot(i + .5 - x, j + .5 - y); if (d < bd) { bd = d; best = [i + .5, j + .5]; } } return best; }
function toss(f, u, x, y, d = .9) { const [ex, ey] = landing(f, Math.max(.5, Math.min(N - .5, x)), Math.max(.5, Math.min(N - .5, y))); u.leap = { sx: u.x, sy: u.y, ex, ey, t: 0, d }; u.tgt = null; }
// a dragon's power, ready when its charge is full
function power(f, u) {
  if (u.hp <= 0 || u.charge < 1) return false; u.charge = 0; const m = 1.24 ** (u.l - 1) * (f.dmul || 1), near = r => f.us.filter(q => q.hp > 0 && Math.hypot(q.x - u.x, q.y - u.y) < r);
  if (u.k === 'kettle') { blast(f, u.x, u.y, 3.4, 330 * m, 2.5); fxAt(f, 'scald', u.x, u.y, 1.1, 4.2); }
  if (u.k === 'tansy') { for (const q of near(5)) { q.hp = Math.min(q.max, q.hp + q.max * .7); q.shield = Math.max(q.shield, 3); } fxAt(f, 'bloom', u.x, u.y, 1.3, 5); }
  if (u.k === 'gloam') { for (const q of f.bs) if (q.hp > 0 && B[q.t].rate && rectDist(q, u.x, u.y) < 6) daze(q, 6); fxAt(f, 'sleep', u.x, u.y, 1.3, 6.5); }
  if (u.k === 'tock') { for (const o of f.dead.filter(o => f.t - o.at < 10)) { const q = drop(f, o.k, o.l, o.x, o.y); q.hp = q.max * .6; q.shield = 1.5; q.back = 1; fxAt(f, 'rewind', o.x, o.y, .9, 1); } f.dead = []; fxAt(f, 'rewind', u.x, u.y, 1.2, 5); }
  f.snd.push('power'); return true;
}
const lamps = f => (f.pct >= 50) + f.hearth + (f.pct >= 100);
const LOOTY = { tap: 1, well: 1, store: 1 };
function seek(f, u) {
  const want = U[u.k].want; let best = null, bd = 1e9, pref = null, pd = 1e9;
  for (const b of f.bs) { if (b.hp <= 0) continue; const d = rectDist(b, u.x, u.y);
    if (b.t !== 'wall' && d < bd) { bd = d; best = b; }
    if (want && (want === 'wall' ? b.t === 'wall' : want === 'def' ? B[b.t].rate && !(b.charm > 0) : LOOTY[b.t]) && d < pd) { pd = d; pref = b; } }
  // a beetle ignores hedges that are farther away than the town itself
  return want === 'wall' && pref && best && pd > bd + 4 ? best : pref || best;
}
const LASTS = { rain: 6, clap: .8, bubble: 1, gale: 1, echo: 1, charm: 1, star: 1.7 };
function callWeather(f, k, x, y) { // rain and thunder are weather, the rest are brewed spells
  const near = f.us.filter(u => u.hp > 0 && Math.hypot(u.x - x, u.y - y) < 2.7);
  if (k === 'charm') { let bd = 3, q = null; for (const b of f.bs) if (b.hp > 0 && B[b.t].rate && b.t !== 'wyrm' && !(b.charm > 0)) { const d = rectDist(b, x, y); if (d < bd) { bd = d; q = b; } } if (!q) return false; q.charm = 11; q.stun = 0; x = q.cx; y = q.cy; }
  if ((k === 'bubble' || k === 'gale' || k === 'echo') && !near.length) return false;
  f.weather.push({ k, x, y, t: 0, d: LASTS[k] }); f.snd.push(k === 'rain' || k === 'clap' ? k : 'magic');
  if (k === 'clap') for (const b of f.bs) if (b.hp > 0 && rectDist(b, x, y) < 2.4) { daze(b, 5); hurtB(f, b, b.t === 'wall' ? 0 : 60 + Math.min(900, b.max * .12)); }
  if (k === 'bubble') for (const u of near) u.shield = 5;
  if (k === 'gale') { const h = f.bs.find(b => b.t === 'hearth' || b.t === 'wyrm'); for (const u of near) { const d = Math.hypot(h.cx - u.x, h.cy - u.y) || 1, s = Math.min(6, Math.max(0, d - 2.2)); toss(f, u, u.x + (h.cx - u.x) / d * s + u.ox, u.y + (h.cy - u.y) / d * s + u.oy, 1); } }
  if (k === 'echo') for (const u of near.filter(u => !u.hero && !u.ghost).slice(0, 10)) { const q = drop(f, u.k, u.l, u.x + u.oy, u.y + u.ox); q.ghost = 12; q.hp = q.max * .7; }
  return true;
}
// the Storm Wyrm: marked lightning, and a wing beat that throws everyone close to it
function wyrmTurn(f, b, dt) {
  const mad = b.hp < b.max / 2, alive = f.us.filter(u => u.hp > 0 && !u.leap && !u.hid); if (!alive.length) return;
  b.beat = (b.beat ?? 9) - dt;
  if (b.beat < 0) { b.beat = mad ? 9 : 13; fxAt(f, 'wing', b.cx, b.cy, .9, 5.5); f.snd.push('roar'); for (const u of alive) { const d = Math.hypot(u.x - b.cx, u.y - b.cy) || 1; if (d < 5.2 && !u.hero) { toss(f, u, u.x + (u.x - b.cx) / d * 3.4, u.y + (u.y - b.cy) / d * 3.4, .7); hurtU(f, u, 20 * b.pow); } } }
  if (b.cd > 0) return; b.cd = mad ? 2 : 3.2; b.kick = .5; f.snd.push('spark');
  for (let i = 0; i < (mad ? 3 : 2); i++) { const u = alive[Math.random() * alive.length | 0]; f.zones.push({ x: u.x, y: u.y, r: 1.9, t: 0, d: 1.25, dmg: 85 * b.pow }); }
}
function step(f, dt) {
  f.time -= dt; f.t += dt;
  for (const w of f.weather) if (w.k === 'star' && w.t < 1.1 && w.t + dt >= 1.1) { blast(f, w.x, w.y, 2.6, 330 * mul(f.mag), 2); fxAt(f, 'burst', w.x, w.y, .7, 3); f.snd.push('clap'); }
  for (const z of f.zones) { z.t += dt; if (z.t >= z.d && !z.hit) { z.hit = 1; fxAt(f, 'zap', z.x, z.y, .5, z.r); f.snd.push('thud'); for (const u of f.us) if (!u.leap && Math.hypot(u.x - z.x, u.y - z.y) < z.r) hurtU(f, u, z.dmg); } } f.zones = f.zones.filter(z => !z.hit);
  for (const tr of f.traps) if (!tr.gone && f.us.some(u => u.hp > 0 && !u.leap && !u.hid && !U[u.k].fly && !U[u.k].over && Math.hypot(u.x - tr.cx, u.y - tr.cy) < .75)) {
    tr.gone = 1; fxAt(f, 'rune', tr.cx, tr.cy, .8, 1.6); f.snd.push('magic');
    for (const u of f.us) if (u.hp > 0 && !u.leap && !U[u.k].fly && Math.hypot(u.x - tr.cx, u.y - tr.cy) < 1.5) { const d = Math.hypot(u.x - 12, u.y - 12) || 1; toss(f, u, u.x + (u.x - 12) / d * 4.5, u.y + (u.y - 12) / d * 4.5); hurtU(f, u, 22 * mul(tr.l)); } }
  for (const w of f.weather) { w.t += dt; if (w.k === 'rain') for (const u of f.us) if (u.hp > 0 && Math.hypot(u.x - w.x, u.y - w.y) < 2.6) u.hp = Math.min(u.max, u.hp + u.max * .1 * dt); }
  f.weather = f.weather.filter(w => w.t < w.d);
  for (const u of f.us) {
    if (u.hp <= 0) continue; const T = U[u.k];
    if (u.ghost && (u.ghost -= dt) <= 0) { u.hp = 0; u.ghost = .001; f.fx.push({ k: 'puff', x: u.x, y: u.y, t: 0, d: .5 }); continue; }
    if (u.leap) { const L = u.leap; L.t += dt; const p = Math.min(1, L.t / L.d); u.x = L.sx + (L.ex - L.sx) * p; u.y = L.sy + (L.ey - L.sy) * p; u.h = Math.sin(p * Math.PI) * 80; if (p >= 1) { u.leap = null; u.h = 0; } u.shield -= dt; continue; }
    const under = u.hid, quick = u.rush > 0 ? 1.4 : 1;
    u.cd -= dt * quick; u.slow -= dt; u.shield -= dt; u.rush -= dt; u.tough -= dt; u.hid = false; u.move = false;
    if (T.hero) u.charge = Math.min(1, u.charge + dt / 24 * f.mod.charge);
    if (T.heal) { // stay with the pack and mend the most hurt
      let pal = null, best = 1e9; for (const q of f.us) if (q.hp > 0 && !U[q.k].heal) { const s = Math.hypot(q.x - u.x, q.y - u.y) + q.hp / q.max * 7; if (s < best) { best = s; pal = q; } }
      if (pal) { const d = Math.hypot(pal.x - u.x, pal.y - u.y); if (d > 1.3) { const s = T.spd * f.mod.spd * dt; u.x += (pal.x - u.x) / d * s; u.y += (pal.y - u.y) / d * s; u.move = true; }
        if (d < 2.6 && u.cd <= 0) { u.cd = 1; const amt = T.heal * 1.24 ** (u.l - 1), wide = f.tricks.glim; let any = 0; for (const q of f.us) if (q.hp > 0 && q.hp < q.max && (q === pal || wide && Math.hypot(q.x - pal.x, q.y - pal.y) < 1.6)) { q.hp = Math.min(q.max, q.hp + amt * (U[q.k].hero ? .6 : 1)); any = 1; } if (any) { u.swing = .25; fxAt(f, 'mend', pal.x, pal.y, .6, .8); } } continue; }
    }
    if (!u.tgt || u.tgt.hp <= 0) { u.tgt = seek(f, u); if (!u.tgt) continue; }
    let b = u.tgt, hit = null;
    if (rectDist(b, u.x, u.y) <= T.range) hit = b;
    else {
      let gx = b.cx, gy = b.cy;
      if (!T.fly) {
        const c = Math.min(N - 1, u.y | 0) * N + Math.min(N - 1, u.x | 0), n = field(f, b, T.dig || T.over)[c];
        if (n >= 0) { const o = f.occ[n]; gx = n % N + .5 + u.ox * .6; gy = (n / N | 0) + .5 + u.oy * .6;
          if (o && o !== b && !((T.dig || T.over) && o.t === 'wall') && rectDist(o, u.x, u.y) <= Math.max(T.range, .55)) hit = o; }
      }
      if (!hit) { const d = Math.hypot(gx - u.x, gy - u.y) || 1, s = Math.min(d, T.spd * f.mod.spd * quick * (u.slow > 0 ? .6 : 1) * dt);
        u.x += (gx - u.x) / d * s; u.y += (gy - u.y) / d * s; u.move = true; u.hid = !!T.dig; const sx = gx - u.x - gy + u.y; if (Math.abs(sx) > .05) u.dir = sx < 0 ? -1 : 1; }
    }
    if (hit) {
      if (under && f.tricks.mole) { for (const q of f.bs) if (q.hp > 0 && rectDist(q, u.x, u.y) < 1.8) daze(q, 2.5); fxAt(f, 'rune', u.x, u.y, .5, 1.5); }
      const sx = hit.cx - u.x - hit.cy + u.y; if (Math.abs(sx) > .1) u.dir = sx < 0 ? -1 : 1;
      if (u.cd <= 0) {
        u.cd = 1; u.swing = .25; const dmg = unitDps(u.k, u.l) * (T.hero ? f.dmul || 1 : 1) * (u.k === 'beetle' && hit.t === 'wall' ? 12 : 1);
        if (u.k === 'beetle' && f.tricks.beetle && hit.t === 'wall') for (const q of f.bs) if (q !== hit && q.t === 'wall' && q.hp > 0 && rectDist(q, hit.cx, hit.cy) < 1.1) hurtB(f, q, dmg * .6);
        if (u.k === 'heron' && f.tricks.heron) hit.mark = 4;
        if (u.k === 'moth' && f.tricks.moth) { hit.burn = 4; hit.burnD = dmg * .3; }
        if (T.splash) { for (const q of f.bs) if (q.hp > 0 && rectDist(q, hit.cx, hit.cy) < T.splash) hurtB(f, q, q === hit ? dmg : dmg * .5); f.fx.push({ k: T.hero ? 'breath' : 'ember', x: hit.cx, y: hit.cy, t: 0, d: .5, c: DR[u.k]?.c, fx: u.x, fy: u.y }); f.snd.push('thud'); }
        else if (T.range > 1) { f.shots.push({ k: u.k === 'heron' ? 'spear' : 'pebble', x: u.x, y: u.y, b: hit, dmg, sp: u.k === 'heron' ? 13 : 9, t: 0, z: 14, skip: u.k === 'frog' && f.tricks.frog && ++u.n % 3 === 0 ? 2 : 0 }); f.snd.push('spit'); }
        else { hurtB(f, hit, dmg); f.snd.push('hit'); }
      }
    }
    if (u.swing > 0) u.swing -= dt;
  }
  for (const b of f.bs) {
    if (b.hit > 0) b.hit -= dt; if (b.hp <= 0) continue; const T = B[b.t]; if (b.mark > 0) b.mark -= dt; if (b.burn > 0) { b.burn -= dt; hurtB(f, b, b.burnD * dt); if (b.hp <= 0) continue; } if (!T.rate) continue;
    if (b.stun > 0) { b.stun -= dt; b.beam = null; b.ramp = 0; continue; }
    b.cd -= dt; if (b.kick > 0) b.kick -= dt;
    if (b.t === 'wyrm') { wyrmTurn(f, b, dt); continue; }
    if (b.charm > 0) { b.charm -= dt; b.beam = null; if (b.cd <= 0) { let q = null, bd = 9; for (const o of f.bs) if (o !== b && o.hp > 0 && o.t !== 'wall' && !(o.charm > 0)) { const d = rectDist(o, b.cx, b.cy); if (d < bd) { bd = d; q = o; } } if (q) { b.cd = .55; b.kick = .2; b.aim = Math.atan2((q.cx + q.cy - b.cx - b.cy) * 16, (q.cx - q.cy - b.cx + b.cy) * 32); f.shots.push({ k: 'love', x: b.cx, y: b.cy, b: q, dmg: 34 * mul(b.l), sp: 9, t: 0, z: 50 }); f.snd.push('flick'); } } continue; }
    const ok = u => { if (!u || u.hp <= 0 || u.hid || u.leap || (U[u.k].fly && !T.air)) return false; const d = Math.hypot(u.x - b.cx, u.y - b.cy); return d <= T.range + 1 + f.mod.range && d >= (T.min || 0); };
    if (!ok(b.u)) { b.u = null; b.ramp = 0; let bd = 1e9; for (const u of f.us) if (ok(u)) { const d = Math.hypot(u.x - b.cx, u.y - b.cy); if (d < bd) { bd = d; b.u = u; } } }
    b.beam = null; if (!b.u) continue;
    b.aim = Math.atan2((b.u.x + b.u.y - b.cx - b.cy) * 16, (b.u.x - b.u.y - b.cx + b.cy) * 32);
    if (b.t === 'lens') { b.beam = b.u; b.ramp = Math.min(1, b.ramp + dt / 4); }
    if (b.cd > 0) continue; b.cd = T.rate; b.kick = .2; const dmg = T.dmg * 1.55 * mul(b.l) * f.mod.def, u = b.u;
    if (b.t === 'chime') { for (const q of f.us) if (q.hp > 0 && !q.hid && !q.leap && Math.hypot(q.x - b.cx, q.y - b.cy) <= T.range + 1 + f.mod.range) { hurtU(f, q, dmg); q.slow = 1.5; } fxAt(f, 'frost', b.cx, b.cy, .9, T.range + 1); f.snd.push('chime'); }
    if (b.t === 'nest') { f.shots.push({ k: 'breath', x: b.cx, y: b.cy, u, dmg, area: 1.2, sp: 8, t: 0, z: 80 }); f.snd.push('spit'); }
    if (b.t === 'sling') { f.shots.push({ k: 'seed', x: b.cx, y: b.cy, u, dmg, sp: 11, t: 0, z: 46 }); f.snd.push('flick'); }
    if (b.t === 'hive') { hurtU(f, u, dmg); u.slow = .7; f.shots.push({ k: 'bee', x: b.cx, y: b.cy, u, dmg: 0, sp: 9, t: 0, z: 50 }); }
    if (b.t === 'gourd') { const d = Math.hypot(u.x - b.cx, u.y - b.cy); f.shots.push({ k: 'gourd', x: b.cx, y: b.cy, sx: b.cx, sy: b.cy, ex: u.x, ey: u.y, dmg, t: 0, d: .5 + d * .1, z: 40, sp: T.splash }); f.snd.push('lob'); }
    if (b.t === 'lens') hurtU(f, u, dmg * (1 + b.ramp * 6));
  }
  const more = []; for (const s of f.shots) {
    s.t += dt;
    if (s.k === 'gourd') { const p = Math.min(1, s.t / s.d); s.x = s.sx + (s.ex - s.sx) * p; s.y = s.sy + (s.ey - s.sy) * p; s.h = Math.sin(p * Math.PI) * 110 + 40 * (1 - p);
      if (p >= 1) { s.dead = 1; f.fx.push({ k: 'burst', x: s.ex, y: s.ey, t: 0, d: .5 }); f.snd.push('thud'); for (const u of f.us) if (u.hp > 0 && !u.hid && !U[u.k].fly && Math.hypot(u.x - s.ex, u.y - s.ey) < s.sp) hurtU(f, u, s.dmg); } continue; }
    const tx = s.u ? s.u.x : s.b.cx, ty = s.u ? s.u.y : s.b.cy, d = Math.hypot(tx - s.x, ty - s.y), m = s.sp * dt;
    s.h = 14 + (s.z - 14) * Math.min(1, d / 5);
    if (d <= m + .1) { s.dead = 1; if (s.area) { fxAt(f, 'ember', tx, ty, .4); for (const u of f.us) if (u.hp > 0 && !u.hid && Math.hypot(u.x - tx, u.y - ty) < s.area) hurtU(f, u, s.dmg); } else if (s.dmg) s.u ? hurtU(f, s.u, s.dmg) : hurtB(f, s.b, s.dmg);
      if (s.skip) { let q = null, bd = 4; for (const o of f.bs) if (o !== s.b && o !== s.was && o.hp > 0 && o.t !== 'wall') { const e = rectDist(o, tx, ty); if (e < bd) { bd = e; q = o; } } if (q) more.push({ k: 'pebble', x: tx, y: ty, b: q, was: s.b, dmg: s.dmg * .8, sp: 9, t: 0, z: 30, skip: s.skip - 1 }); } } else { s.x += (tx - s.x) / d * m; s.y += (ty - s.y) / d * m; }
  }
  f.shots = f.shots.filter(s => !s.dead).concat(more);
  for (const e of f.fx) e.t += dt; f.fx = f.fx.filter(e => e.t < e.d);
}
// raiders sent at your own town in Stand guard
function guardWave(h, n, r) {
  let pop = [6, 14, 34, 66, 100, 122][h - 1] * (1 + Math.min(n, 12) * .06), t = 1.5; const out = [], a0 = r() * 4 | 0;
  const pool = UK.filter(k => U[k].at <= Math.max(1, h));
  while (pop > 0) { const k = pool[r() * pool.length | 0], m = Math.max(1, Math.round((3 + r() * 5) / U[k].pop)), side = (a0 + (r() < .3 ? 1 : 0)) % 4, p = 4 + r() * 16;
    for (let i = 0; i < m && pop > 0; i++) { const q = p + (r() - .5) * 4, e = .4 + r(); out.push({ k, t: t + i * .25, x: side === 0 ? e : side === 2 ? N - e : q, y: side === 1 ? e : side === 3 ? N - e : q }); pop -= U[k].pop; }
    t += 2 + r() * 4; }
  return out.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { power, newBattle, drop, canDrop, step, lamps, guardWave, callWeather };
