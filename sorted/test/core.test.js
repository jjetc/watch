// node --test sorted/test/core.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');
const T = '2026-12-30'; // a Wednesday
const q = (s, now = '10:00') => C.parseQuick(s, T, now);
const is = (s, title, date = '', time = '', repeat = '') => assert.deepEqual(q(s), { title, date, time, repeat }, s);

test('quick add understands dates and times', () => {
  is('call mom tomorrow 3pm', 'call mom', '2026-12-31', '15:00');
  is('Dentist friday at 9:30am', 'Dentist', '2027-01-01', '09:30');
  is('trash every monday', 'trash', '2027-01-04', '', 'weekly');
  is('stretch every day', 'stretch', T, '', 'daily');
  is('passport jan 5', 'passport', '2027-01-05');
  is('passport on 5th of', 'passport on 5th of');
  is('party 31 december', 'party', '2026-12-31');
  is('review next friday', 'review', '2027-01-08');
  is('review next wed', 'review', '2027-01-06');
  is('check in 2 weeks', 'check', '2027-01-13');
  is('meds 9am', 'meds', '2026-12-31', '09:00');
  is('lunch at noon', 'lunch', T, '12:00');
  is('movie tonight', 'movie', T, '20:00');
});
test('quick add leaves ordinary words alone', () => {
  for (const s of ['buy sun cream', 'ask may about 2 tickets', 'buy 3 eggs', 'tomorrow', 'sat nav fix', 'pay 25:99'])
    assert.equal(q(s).title, s);
  is('leap feb 29', 'leap', '2028-02-29');
  is('bad feb 31', 'bad feb 31');
});
test('month ends keep their original day', () => {
  let d = '2027-01-31';
  const seen = [1, 2, 3].map(() => d = C.nextDate(d, 'monthly', 31));
  assert.deepEqual(seen, ['2027-02-28', '2027-03-31', '2027-04-30']);
  assert.equal(C.nextDate('2028-02-29', 'yearly', 29), '2029-02-28');
  assert.equal(C.nextDate('2027-01-15', 'semimonthly'), '2027-01-31');
  assert.equal(C.nextDate('2026-12-31', 'semimonthly'), '2027-01-15');
  assert.equal(C.advancePast('2026-12-01', 'weekly', 1, T), '2027-01-05');
});
test('money parsing', () => {
  assert.equal(C.parseMoney('$1,234.56'), 123456);
  assert.equal(C.parseMoney('12,50'), 1250);
  assert.equal(C.parseMoney('1,234'), 123400);
  assert.equal(C.parseMoney('-20'), -2000);
  for (const bad of ['', 'abc', '1.2.3', '-']) assert.equal(C.parseMoney(bad), null);
});
test('left until payday counts repeated and overdue bills, not ones due on payday', () => {
  const bills = [
    { amount: 1000, due: '2026-12-28', freq: 'weekly', anchor: 28 }, // 28th, 4th
    { amount: 5000, due: '2027-01-08', freq: 'monthly', anchor: 8 }, // on payday: excluded
    { amount: 300, due: '2027-01-02', freq: 'once' }];
  const r = C.untilPayday({ balance: 10000, payday: '2027-01-08' }, bills, T);
  assert.equal(r.billTotal, 2300); assert.equal(r.left, 7700);
  assert.equal(r.days, 9); assert.equal(r.perDay, 855);
  assert.equal(C.untilPayday({ balance: null, payday: T }, bills, T), null);
});
test('streaks skip unscheduled days and forgive an unfinished today', () => {
  const h = { target: 1, days: [1, 3, 5], log: { '2026-12-28': 1, '2026-12-25': 1, '2026-12-21': 1 } };
  assert.equal(C.streak(h, T), 2);
  h.log[T] = 1; assert.equal(C.streak(h, T), 3);
  h.target = 2; assert.equal(C.streak(h, T), 0);
});
test('decision scoring uses weights', () => {
  const d = { criteria: [{ id: 'a', weight: 3 }, { id: 'b', weight: 1 }], options: [
    { id: 'x', name: 'X', ratings: { a: 1, b: 5 } }, { id: 'y', name: 'Y', ratings: { a: 5, b: 1 } }] };
  assert.deepEqual(C.scoreDecision(d).map(o => [o.id, o.score]), [['y', 75], ['x', 25]]);
});
test('calendar export escapes, folds and repeats', () => {
  const s = C.toICS([{ id: 'a', title: 'Rent, due; ' + 'é'.repeat(80), date: '2027-01-31', time: '', repeat: 'monthly' }], '20261230T000000Z');
  assert.match(s, /SUMMARY:Rent\\, due\\; /);
  assert.match(s, /BYMONTHDAY=28,29,30,31;BYSETPOS=-1/);
  for (const l of s.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});
test('normalize drops junk from imported files and is stable', () => {
  const s = C.normalize({ tasks: [{ id: '"><img>', title: 'ok', date: '2027-02-31', repeat: 'daily' }, null, { title: 5 }],
    bills: [{ name: 'x', due: 'nope' }], habits: [{ name: 'h', days: [1, 9], log: { bad: 1, [T]: 2 } }], days: { x: {} },
    decisions: [{ title: 'd', criteria: [{ id: 'c', name: 'n', weight: 3 }], options: [{ id: 'o', name: 'o', ratings: { c: 4 } }] }] });
  assert.equal(s.tasks.length, 1); assert.match(s.tasks[0].id, /^\w+$/);
  assert.equal(s.tasks[0].date, ''); assert.equal(s.tasks[0].repeat, '');
  assert.equal(s.bills.length, 0);
  assert.deepEqual(s.habits[0].days, [1]); assert.deepEqual(s.habits[0].log, { [T]: 2 });
  assert.deepEqual(C.normalize(JSON.parse(JSON.stringify(s))), s);
  assert.deepEqual(C.normalize('x'), C.empty());
});
