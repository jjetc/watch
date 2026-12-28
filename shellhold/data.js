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
  chime: { n: 'Frost Chime', s: 2, hp: 420, cost: 1200, time: 45, have: [0,0,1,1,2,2], cur: 'amber', kind: 'def',
    range: 3.6, rate: 1.7, dmg: 9, air: 1, d: 'Every ring chills all raiders around it, on foot or in the air.' },
  nest: { n: 'Dragon Nest', s: 3, hp: 620, cost: 700, time: 30, have: [0,1,1,1,1,1], cur: 'dew', kind: 'magic',
    range: 5, rate: 1.7, dmg: 17, air: 1, d: 'Hatch and raise dragons here. One flies with every raid, and it guards the town at home.' },
  cauldron: { n: 'Moon Cauldron', s: 2, hp: 420, cost: 600, time: 25, have: [0,1,1,1,1,1], cur: 'dew', kind: 'magic',
    d: 'Brews spells to carry into raids. Each level holds one more and teaches new magic.' },
  snare: { n: 'Rune Snare', s: 1, hp: 100, cost: 120, time: 0, have: [0,2,4,6,8,10], cur: 'amber', kind: 'magic', trap: 1,
    d: 'Raiders cannot see it. Step on one and the whole group is thrown back out of town.' },
  wyrm: { n: 'Storm Wyrm', s: 4, hp: 1, have: [0,0,0,0,0,0], kind: 'boss', range: 11, rate: 3.4, air: 1, d: '' },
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
U.glim = { n: 'Nightlight', hp: 95, dps: 5, spd: 1.9, range: .7, pop: 3, cost: 160, time: 11, at: 3, fly: 1, heal: 24, d: 'A firefly that follows the pack and mends whoever is hurt.' };
U.heron = { n: 'Stilt Heron', hp: 190, dps: 38, spd: 1.6, range: 4.4, pop: 4, cost: 320, time: 17, at: 5, over: 1, d: 'Steps clean over brambles and throws its spear a long way.' };
const UK = Object.keys(U); // the ones you train; dragons join U below

// one special per raider, learned once with amber
const TRICKS = {
  hog: ['Last Laugh', 'Bursts into flying spines when it falls.', 400, 1], frog: ['Skipping Stone', 'Every third pebble skips on to two more buildings.', 600, 1],
  beetle: ['Ground Pound', 'Each blow also cracks the brambles beside it.', 1200, 2], badger: ['Grumpy Roar', 'At half health it takes half damage and hurries everyone near it.', 1600, 2],
  mole: ['Rude Surprise', 'Buildings nearby are dazed when it pops up.', 2600, 3], glim: ['Wide Glow', 'Mends the whole group around its friend.', 3000, 3],
  moth: ['Slow Burn', 'What it hits keeps burning.', 5000, 4], heron: ['Marked', 'Its target takes a third more damage from everyone.', 9000, 5],
};
const DR = {
  kettle: { n: 'Kettle', hp: 850, dps: 46, spd: 1.6, range: 1.3, splash: 1.3, at: 1, cost: 500, c: '#e0763c', p: 'Boil Over', pd: 'Scalding steam bursts out, wrecking buildings and withering brambles.', d: 'A round copper dragon, always just about to whistle.' },
  tansy: { n: 'Tansy', hp: 1050, dps: 34, spd: 1.6, range: 1.3, splash: 1.1, at: 2, cost: 1600, c: '#5fb86a', p: 'Full Bloom', pd: 'Heals every raider around her and shields them for a moment.', d: 'A garden dragon. Flowers open wherever she naps.' },
  gloam: { n: 'Gloam', hp: 800, dps: 44, spd: 1.8, range: 1.6, splash: 1.1, at: 3, cost: 4500, c: '#6a5ad0', p: 'Lullaby', pd: 'Every defence close by falls asleep for six seconds.', d: 'A dusk dragon with a crescent for a crown.' },
  tock: { n: 'Tock', hp: 1000, dps: 50, spd: 1.5, range: 1.4, splash: 1.1, at: 4, cost: 11000, c: '#d8a83c', p: 'Turn Back', pd: 'Winds time back: raiders who fell in the last ten seconds stand up again.', d: 'Clockwork, polite, and never late.' },
};
for (const k in DR) U[k] = { ...DR[k], pop: 0, fly: 1, hero: 1, time: 0 };
const feedCost = (k, l) => Math.round(DR[k].cost * .8 * 2 ** (l - 1) / 50) * 50; // from level l to l + 1
const SPELLS = {
  bubble: { n: 'Bubble', at: 1, cost: 120, time: 15, d: 'Nothing can hurt raiders inside it for five seconds.' },
  gale: { n: 'Leap Wind', at: 1, cost: 140, time: 15, d: 'Lifts raiders over the brambles and sets them down nearer the Hearth.' },
  echo: { n: 'Echo', at: 2, cost: 320, time: 25, d: 'Raiders in the circle gain a ghostly twin for twelve seconds.' },
  charm: { n: 'Turncoat', at: 3, cost: 700, time: 35, d: 'One defence switches sides and fires on its own town.' },
  star: { n: 'Falling Star', at: 4, cost: 1500, time: 45, d: 'A star lands where you point, after a moment. Look out below.' },
};
const SK = Object.keys(SPELLS), POT = [2, 3, 4, 5, 6, 7];
const OMENS = [
  { n: 'Tailwind', d: 'raiders move much faster', m: { spd: 1.35 } }, { n: 'Thick fog', d: 'defences cannot see as far', m: { range: -1.2 } },
  { n: 'Golden dusk', d: 'double loot, but defences hit harder', m: { loot: 2, def: 1.3 } }, { n: 'Dragon moon', d: 'dragon powers charge twice as fast', m: { charge: 2 } },
  { n: 'Dry season', d: 'brambles are half as strong', m: { wall: .5 } }, { n: 'Echoing sky', d: 'one free Echo spell', m: { echo: 1 } },
];
const fury = h => h < 3 ? 1 : 1 + (h - 2) * .1 + (h - 2) ** 2 * .05; // bigger rivals hit harder than your own defences do
const wyrmHp = t => Math.round(13000 * 1.5 ** (t - 1));
function wyrmLair(tier, hp, h) {
  const l = Math.min(MAXL, Math.max(2, h - 1 + (tier > 3)));
  let id = 2; const o = (t, x, y) => ({ id: id++, t, x, y, l });
  return [{ id: 1, t: 'wyrm', x: 10, y: 10, l: 1, hp, max: wyrmHp(tier) }, o('sling', 5, 5), o('sling', 17, 17), o('sling', 17, 5), o('sling', 5, 17),
    ...(tier > 1 ? [o('hive', 11, 4), o('hive', 11, 18)] : []), ...(tier > 2 ? [o('chime', 4, 11), o('chime', 18, 11)] : [])];
}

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
  ['Scorchwater', 6, 3, 149, 'Steam on the horizon. Something is nesting.'],
  ['Hollow Lantern', 6, 4, 157, 'Every light on this shell is a trick.'],
  ['Mother Tempest', 6, 1, 163, 'The Storm Wyrm slept here once.'],
  ['The First Shell', 6, 2, 173, 'All turtles come from this one.'],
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
  if (seed > 140 && h > 2) near('nest', 5);
  many('lens', 3); many('gourd', 3.4); many('hive', 5); many('sling', 5.4, h === 1 ? .5 : .85); many('store', 4.5);
  many('tap', 7.5, .8); many('well', 7.5, .8); near('burrow', 8); near('camp', 9);
  if (h > 2) { if (seed <= 140) near('nest', 6); many('chime', 5); } if (h > 1) near('cauldron', 7);
  for (let i = 0; i < B.snare.have[h - 1]; i++) near('snare', 4 + r() * 5);
  return out;
}
if (typeof module !== 'undefined') module.exports = { fury, MAXL, TRICKS, DR, SPELLS, SK, OMENS, wyrmHp, wyrmLair, N, B, U, UK, TURTLES, makeTown, hpOf, unitHp, unitDps, mul, rng, RAID_TIME, costOf, KEEP_H, KEEP_S, HEARTH_COST };
