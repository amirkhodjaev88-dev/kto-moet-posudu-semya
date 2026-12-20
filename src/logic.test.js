import test from 'node:test'
import assert from 'node:assert/strict'
import { streak, nextUp, memberStats, familyStats, plural, inPeriod, buckets, weekIdx } from './logic.js'

const now = new Date(2026, 11, 12, 20, 0) // Sat 12 Dec 2026
const at = (d, h = 19) => new Date(2026, 11, d, h).toISOString()
const members = [{ id: 'a', name: 'Аня' }, { id: 'b', name: 'Боря' }, { id: 'c', name: 'Вера' }]
const entries = [
  { id: 1, member_id: 'a', done_at: at(12) },
  { id: 2, member_id: 'b', done_at: at(11) },
  { id: 3, member_id: 'a', done_at: at(5, 7) },
  { id: 4, member_id: 'a', done_at: at(5, 23) },
]

test('streak', () => {
  assert.deepEqual(streak([5, 4, 3, 1], 5), { current: 3, best: 3 })
  assert.deepEqual(streak([4, 3], 5), { current: 2, best: 2 }) // unfinished current period doesn't break it
  assert.deepEqual(streak([3, 1, 0], 5), { current: 0, best: 2 })
  assert.deepEqual(streak([], 5), { current: 0, best: 0 })
})

test('nextUp: never-washed first, then longest ago', () => {
  assert.equal(nextUp(members, entries, now).id, 'c')
  assert.equal(nextUp(members.slice(0, 2), entries, now).id, 'b')
  assert.equal(nextUp([], entries, now), null)
})

test('memberStats', () => {
  const s = memberStats(members[0], entries, now)
  assert.equal(s.total, 3)
  assert.equal(s.week, 1) // week starts Mon 7 Dec
  assert.equal(s.month, 3)
  assert.equal(s.maxPerDay, 2)
  assert.equal(s.early, true)
  assert.equal(s.late, true)
  assert.equal(s.streak, 2) // weeks of 30 Nov and 7 Dec
  assert.equal(s.last, at(12))
})

test('familyStats + periods', () => {
  const f = familyStats(entries, now)
  assert.deepEqual([f.today, f.week, f.month, f.total, f.streak], [1, 2, 4, 4, 2])
  assert.equal(inPeriod(at(7, 0), 'week', now), true) // Monday
  assert.equal(inPeriod(new Date(2026, 11, 6, 23).toISOString(), 'week', now), false) // Sunday before
  assert.equal(new Date(2026, 11, 7).getDay(), 1)
  assert.equal(weekIdx(new Date(2026, 11, 7)), weekIdx(new Date(2026, 11, 13, 23)))
})

test('buckets', () => {
  const b = buckets(entries, 'week', 2, now)
  assert.equal(b[1].start.getDate(), 7)
  assert.deepEqual(b.map(x => x.total), [2, 2])
})

test('plural', () => {
  assert.deepEqual([1, 2, 5, 11, 21, 22, 112].map(n => plural(n, 'раз', 'раза', 'раз!')), ['раз', 'раза', 'раз!', 'раз!', 'раз', 'раза', 'раз!'])
})
