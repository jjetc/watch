// Shellhold: all the numbers. Change balance here.
const N = 24;            // the shell is N x N tiles
const MAXL = 6;          // highest level of anything
const RAID_TIME = 150;   // seconds

// have[h-1] = how many you may own at Hearth Tree level h
const B = {
  hearth: { n: 'Hearth Tree', s: 3, hp: 1300, have: [1,1,1,1,1,1], cur: 'amber', kind: 'town',
    d: 'The heart of your town. Growing it unlocks new buildings and raises every level limit.' },
  tap: { n: 'Amber Tap', s: 2, hp: 320, cost: 150, time: 8, have: [1,2,3,4,4,5], cur: 'dew', kind: 'town',
    d: 'Slowly draws amber from an old stump. Tap it to collect.' },
  well: { n: 'Dew Leaf', s: 2, hp: 320, cost: 150, time: 8, have: [1,2,3,4,4,5], cur: 'amber', kind: 'town',
    d: 'Curled leaves that catch the morning dew. Tap it to collect.' },
  store: { n: 'Mushroom Store', s: 2, hp: 480, cost: 300, time: 15, have: [1,2,2,3,3,4], cur: 'amber', kind: 'town',
    d: 'Raises how much amber and dew you can keep.' },
  burrow: { n: 'Burrow', s: 3, hp: 450, cost: 300, time: 15, have: [1,1,1,1,1,1], cur: 'dew', kind: 'town',
    d: 'Trains your raiders. Each level makes them stronger and calls new creatures.' },
  camp: { n: 'Campfire', s: 3, hp: 300, cost: 350, time: 15, have: [1,1,2,2,3,3], cur: 'dew', kind: 'town',
    d: 'Room for raiders to rest. More camps mean bigger raids.' },
  sling: { n: 'Seed Sling', s: 2, hp: 400, cost: 250, time: 12, have: [2,3,4,5,6,7], cur: 'amber', kind: 'def',
    range: 6, rate: .9, dmg: 15, air: 1, d: 'Flicks hard seeds at one target. Reaches ground and air.' },
  hive: { n: 'Hive Post', s: 2, hp: 360, cost: 500, time: 25, have: [0,1,2,2,3,4], cur: 'amber', kind: 'def',
    range: 4.6, rate: .3, dmg: 4.2, air: 1, d: 'Angry bees sting quickly and slow their target.' },
  gourd: { n: 'Gourd Lobber', s: 2, hp: 400, cost: 900, time: 40, have: [0,0,1,2,2,3], cur: 'amber', kind: 'def',
    range: 8.5, min: 2.2, rate: 2.8, dmg: 30, splash: 1.4, d: 'Lobs bursting gourds at groups. Cannot hit flyers or anything too close.' },
  lens: { n: 'Sun Lens', s: 2, hp: 560, cost: 2200, time: 80, have: [0,0,0,1,2,2], cur: 'amber', kind: 'def',
    range: 5.4, rate: .1, dmg: 1.6, air: 1, d: 'Focuses sunlight on one target. The beam gets hotter the longer it holds.' },
  wall: { n: 'Bramble', s: 1, hp: 330, cost: 20, time: 0, have: [16,36,56,76,96,110], cur: 'amber', kind: 'wall',
    d: 'Thorny hedge that slows ground raiders. Grows instantly.' },
};
const HEARTH_COST = [0, 700, 2400, 7000, 16000, 32000], HEARTH_TIME = [0, 30, 90, 240, 480, 900];
const PROD = [60, 100, 150, 220, 300, 400];           // per minute
const HOLD = [500, 1100, 2200, 4000, 6500, 10000];    // kept inside a tap or leaf
const KEEP_H = [2000, 3200, 5000, 8000, 12000, 16000], KEEP_S = [1500, 3500, 8000, 16000, 26000, 40000];
const ROOM = [20, 26, 32, 38, 44, 50];

const U = {
  hog:    { n: 'Bristle', hp: 78, dps: 15, spd: 2.3, range: .45, pop: 1, cost: 25, time: 3, at: 1, d: 'A quick hedgehog. Attacks whatever is nearest.' },
  frog:   { n: 'Pond Archer', hp: 40, dps: 14, spd: 1.9, range: 3.3, pop: 1, cost: 40, time: 4, at: 1, d: 'Spits pebbles over brambles. Keep it behind someone tougher.' },
  beetle: { n: 'Ram Beetle', hp: 190, dps: 12, spd: 1.9, range: .45, pop: 2, cost: 80, time: 7, at: 2, want: 'wall', d: 'Goes for brambles first and hits them 12 times harder.' },
  badger: { n: 'Old Badger', hp: 680, dps: 27, spd: 1.25, range: .5, pop: 5, cost: 200, time: 15, at: 2, want: 'def', d: 'Slow and very tough. Heads straight for defences.' },
  mole:   { n: 'Tunnel Mole', hp: 150, dps: 26, spd: 1.7, range: .5, pop: 3, cost: 150, time: 11, at: 3, want: 'loot', dig: 1, d: 'Digs under brambles, unseen until it surfaces. Loves stores.' },
  moth:   { n: 'Ember Moth', hp: 170, dps: 30, spd: 1.7, range: .7, pop: 4, cost: 240, time: 16, at: 4, want: 'def', fly: 1, splash: 1.5, d: 'Flies over everything and drops embers on defences.' },
};
const UK = Object.keys(U);

const TURTLES = [
  // name, hearth level, layout style, seed, line
  ['Pebblewink', 1, 0, 11, 'A sleepy youngster with no hedges at all.'],
  ['Mossy Dot', 1, 4, 23, 'Two little gardens, one sling.'],
  ['Drizzle', 2, 1, 37, 'One neat hedge around the tree.'],
  ['Barnacle Bo', 2, 3, 41, 'Hedges set on the slant.'],
  ['Aunt Thistle', 3, 2, 59, 'Her hedge has rooms. Bring beetles.'],
  ['Sir Slumber', 3, 1, 67, 'Watch for his gourds.'],
  ['Twinfin', 4, 4, 71, 'Two strongholds, one sun lens.'],
  ['Marrowgate', 4, 2, 83, 'Spread out, or be flattened.'],
  ['Quiet Agatha', 5, 3, 97, 'She says little. Her bees say plenty.'],
  ['Cinderback', 5, 2, 103, 'Two lenses, well guarded.'],
  ['Ninefathom', 6, 1, 113, 'Deep hedges and deeper stores.'],
  ['The Long Elder', 6, 2, 131, 'The oldest shell in the sky.'],
];

const mul = l => 1.28 ** (l - 1);
const hpOf = (t, l) => Math.round(t === 'wall' ? B[t].hp * 1.55 ** (l - 1) : B[t].hp * 1.7 * mul(l));
const costOf = (t, l) => t === 'hearth' ? HEARTH_COST[l - 1] : t === 'wall' ? [20, 60, 160, 380, 800, 1500][l - 1]
  : Math.round(B[t].cost * 2.25 ** (l - 1) / 10) * 10;
const timeOf = (t, l) => t === 'hearth' ? HEARTH_TIME[l - 1] : Math.round(B[t].time * 2.1 ** (l - 1));
const unitHp = (k, l) => Math.round(U[k].hp * 1.24 ** (l - 1));
const unitDps = (k, l) => U[k].dps * 1.24 ** (l - 1);

function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Grow a rival town. style: 0 open, 1 ring, 2 ring with rooms, 3 slanted ring, 4 two gardens
function makeTown(seed, h, style) {
  const r = rng(seed), out = [], occ = new Uint8Array(N * N); let id = 1;
  const free = (x, y, s) => { if (x < 3 || y < 3 || x + s > N - 3 || y + s > N - 3) return false;
    for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) if (occ[j * N + i]) return false; return true; };
  const put = (t, x, y) => { const s = B[t].s; if (!free(x, y, s)) return false;
    for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) occ[j * N + i] = 1;
    out.push({ id: id++, t, x, y, l: t === 'hearth' || r() < .7 ? h : Math.max(1, h - 1) }); return true; };
  put('hearth', 10, 10);
  let left = Math.round(B.wall.have[h - 1] * .95);
  const w = (x, y) => { if (left > 0 && !(style < 3 && h < 3 && r() < .08) && put('wall', x, y)) left--; };
  const box = (a, b, c, d) => { for (let i = a; i <= c; i++) { w(i, b); w(i, d); } for (let j = b + 1; j < d; j++) { w(a, j); w(c, j); } };
  if (style === 1) { box(h < 3 ? 8 : 6, h < 3 ? 8 : 6, h < 3 ? 14 : 16, h < 3 ? 14 : 16); if (h > 4) box(9, 9, 13, 13); }
  if (style === 2) { box(6, 6, 16, 16); for (let i = 7; i < 16; i++) if (i < 10 || i > 12) { w(i, 11); w(11, i); } }
  if (style === 3) for (let i = 0; i <= 8; i++) for (const [x, y] of [[11 - i, 3 + i], [11 + i, 3 + i], [11 - i, 19 - i], [11 + i, 19 - i],
    [10 - i, 3 + i], [12 + i, 3 + i], [10 - i, 19 - i], [12 + i, 19 - i]]) w(x, y);
  if (style === 4) { box(4, 4, 8, 8); if (h > 1) box(14, 14, 18, 18); }
  const near = (t, want) => { let best, bs = 1e9;
    for (let k = 0; k < 140; k++) { const s = B[t].s, x = 3 + (r() * (N - 6 - s + 1) | 0), y = 3 + (r() * (N - 6 - s + 1) | 0);
      if (!free(x, y, s)) continue;
      let q = Math.abs(Math.hypot(x + s / 2 - 11.5, y + s / 2 - 11.5) - want) + r();
      for (const o of out) if (o.t === t) q += Math.max(0, 6 - Math.hypot(o.x - x, o.y - y)) * .5;
      if (q < bs) { bs = q; best = [x, y]; } }
    if (best) put(t, ...best); };
  const many = (t, d, part = 1) => { for (let i = 0; i < Math.ceil(B[t].have[h - 1] * part); i++) near(t, d); };
  many('lens', 3); many('gourd', 3.4); many('hive', 5); many('sling', 5.4, h === 1 ? .5 : .85); many('store', 4.5);
  many('tap', 7.5, .8); many('well', 7.5, .8); near('burrow', 8); near('camp', 9);
  return out;
}
if (typeof module !== 'undefined') module.exports = { N, B, U, UK, TURTLES, makeTown, hpOf, unitHp, unitDps, mul, rng, RAID_TIME, costOf, KEEP_H, KEEP_S, HEARTH_COST };
