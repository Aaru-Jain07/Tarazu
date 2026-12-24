import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { soFar, upiRef, todayIST, inDaysText } from '../web/js/clock.js';
import { festivals, upcomingFestival, festivalOn } from '../web/js/engine.js';

test('the shop day is the day in India, whatever the computer says', () => { assert.equal(todayIST(new Date('2026-12-24T18:29:00Z')), '2026-12-24'); assert.equal(todayIST(new Date('2026-12-24T18:31:00Z')), '2026-12-25'); });
test('the next festival follows the date, across years', () => {
  const n = d => { const f = festivals(d)[0]; return [f.name, f.inDays]; };
  assert.deepEqual(n('2026-12-23'), ['Christmas', 2]); assert.deepEqual(n('2026-12-25'), ['Christmas', 0]); assert.deepEqual(n('2026-12-26'), ['Makar Sankranti', 19]); assert.deepEqual(n('2027-10-20'), ['Diwali', 9]); assert.deepEqual(n('2031-12-30'), ['Makar Sankranti', 15]);
  assert.equal(upcomingFestival('2026-12-26', 9, 'maida'), null); assert.equal(upcomingFestival('2027-01-08', 9, 'jaggery').name, 'Makar Sankranti'); assert.equal(festivalOn('2026-12-25').name, 'Christmas'); assert.equal(festivalOn('2026-12-26'), null);
  assert.deepEqual([0, 1, 5].map(inDaysText), ['today', 'tomorrow', 'in 5 days']);
});
test('no sample entry is ever in the future, and the order of the day is kept', () => { const T = ['07:30', '08:40', '12:09', '17:35', '20:10']; for (const now of ['00:00', '00:10', '06:00', '09:20', '15:00', '20:14', '23:50']) { const r = T.map(t => soFar(t, now)); assert.ok(r.every(t => t <= now), now + ' ' + r); assert.deepEqual(r, [...r].sort()); } assert.equal(soFar('12:09', '21:00'), '12:09'); });
test('sample UPI refs carry the day they were made', () => { assert.equal(upiRef('2026-12-23', '12409983'), '635712409983'); assert.equal(upiRef('2027-01-01', '12409983'), '700112409983'); });
test('the sample shop moves with the calendar', () => {
  for (const [at, last, day] of [['2026-12-25T10:00:00+05:30', 'Dec', '25/12/2026'], ['2027-01-01T09:00:00+05:30', 'Jan', '01/01/2027'], ['2028-02-29T21:00:00+05:30', 'Feb', '29/02/2028']]) {
    const code = `const R = Date, T = R.parse('${at}'); globalThis.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } }; const S = await import('./web/js/shop.js'); console.log(JSON.stringify([S.MONTHS.at(-1).label, S.SAMPLE_BILL.match(/Date: (\\S+)/)[1], S.LEDGER.at(-1).date, S.INBOX[0].text, S.MONTHS_SO_FAR.at(-1).sales <= S.MONTHS.at(-1).sales]))`;
    const [m, d, l, sms, ok] = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code])); assert.equal(m, last); assert.equal(d, day); assert.equal(l, day.split('/').reverse().join('-')); assert.ok(sms.includes(day.replace(/\//g, '-').replace(/-20/, '-'))); assert.ok(ok);
  }
});
