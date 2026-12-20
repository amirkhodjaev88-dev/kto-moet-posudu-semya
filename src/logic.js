// Pure date/stat helpers. `entries` are always sorted newest first (the store guarantees it).
export const DAY = 864e5
const pad = n => String(n).padStart(2, '0')

// Integer day/week/month numbers in local time: DST-safe and easy to compare.
export const dayIdx = d => { const x = new Date(d); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY }
export const weekIdx = d => Math.floor((dayIdx(d) + 3) / 7) // weeks start on Monday
export const monthIdx = d => { const x = new Date(d); return x.getFullYear() * 12 + x.getMonth() }
export const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}` }
export const weekStart = w => { const d = new Date((w * 7 - 3) * DAY); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) }

export function inPeriod(date, period, now = new Date()) {
  if (period === 'today') return dayIdx(date) === dayIdx(now)
  if (period === 'week') return weekIdx(date) === weekIdx(now)
  if (period === 'month') return monthIdx(date) === monthIdx(now)
  return true
}

// Current run ending at `nowIdx` (or the step before it, so an unfinished day/week doesn't break it) and best run ever.
export function streak(idxs, nowIdx) {
  const s = new Set(idxs)
  let current = 0
  for (let i = s.has(nowIdx) ? nowIdx : nowIdx - 1; s.has(i); i--) current++
  let best = 0, run = 0
  ;[...s].sort((a, b) => a - b).forEach((v, k, a) => { run = k && v === a[k - 1] + 1 ? run + 1 : 1; best = Math.max(best, run) })
  return { current, best }
}

const countBy = (entries, key) => entries.reduce((o, e) => ((o[key(e)] = (o[key(e)] || 0) + 1), o), {})

export function memberStats(m, entries, now = new Date()) {
  const mine = entries.filter(e => e.member_id === m.id)
  const n = p => mine.filter(e => inPeriod(e.done_at, p, now)).length
  const hours = mine.map(e => new Date(e.done_at).getHours())
  const st = streak(mine.map(e => weekIdx(e.done_at)), weekIdx(now))
  const prevMonth = entries.filter(e => monthIdx(e.done_at) === monthIdx(now) - 1)
  const prevCounts = countBy(prevMonth, e => e.member_id)
  return {
    total: mine.length, today: n('today'), week: n('week'), month: n('month'),
    last: mine[0]?.done_at ?? null,
    streak: st.current, bestStreak: st.best,
    maxPerDay: Math.max(0, ...Object.values(countBy(mine, e => dayIdx(e.done_at)))),
    early: hours.some(h => h >= 4 && h < 8), late: hours.some(h => h >= 23 || h < 4),
    weekend: mine.filter(e => [0, 6].includes(new Date(e.done_at).getDay())).length,
    champion: !!prevCounts[m.id] && prevCounts[m.id] === Math.max(...Object.values(prevCounts)),
  }
}

export function familyStats(entries, now = new Date()) {
  const n = p => entries.filter(e => inPeriod(e.done_at, p, now)).length
  const st = streak(entries.map(e => dayIdx(e.done_at)), dayIdx(now))
  return { today: n('today'), week: n('week'), month: n('month'), total: entries.length, streak: st.current, bestStreak: st.best }
}

// Whoever washed longest ago goes next (never washed = first); ties go to fewer washes this month, then join order.
export function nextUp(members, entries, now = new Date()) {
  const last = id => { const t = entries.find(e => e.member_id === id)?.done_at; return t ? Date.parse(t) : 0 }
  const month = id => entries.filter(e => e.member_id === id && inPeriod(e.done_at, 'month', now)).length
  return [...members].sort((a, b) => last(a.id) - last(b.id) || month(a.id) - month(b.id))[0] ?? null
}

export function ranking(members, entries, period, now = new Date()) {
  const c = countBy(entries.filter(e => inPeriod(e.done_at, period, now)), e => e.member_id)
  return members.map(m => ({ m, count: c[m.id] || 0 })).sort((a, b) => b.count - a.count)
}

// Last `n` weeks or months, oldest first: [{ start, total, counts: { memberId: n } }]
export function buckets(entries, kind, n, now = new Date()) {
  const idx = kind === 'week' ? weekIdx : monthIdx
  const cur = idx(now)
  return Array.from({ length: n }, (_, k) => {
    const i = cur - n + 1 + k
    const list = entries.filter(e => idx(e.done_at) === i)
    return {
      start: kind === 'week' ? weekStart(i) : new Date(Math.floor(i / 12), i % 12, 1),
      total: list.length, counts: countBy(list, e => e.member_id),
    }
  })
}

export const weekdays = entries => {
  const out = [0, 0, 0, 0, 0, 0, 0]
  entries.forEach(e => out[(new Date(e.done_at).getDay() + 6) % 7]++)
  return out
}

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🫧', title: 'Первая тарелка', desc: 'Помыть посуду впервые', test: s => s.total >= 1 },
  { id: 'ten', icon: '🥉', title: 'Десятка', desc: 'Помыть посуду 10 раз', test: s => s.total >= 10 },
  { id: 'fifty', icon: '🥈', title: 'Полсотни', desc: 'Помыть посуду 50 раз', test: s => s.total >= 50 },
  { id: 'hundred', icon: '🥇', title: 'Легенда кухни', desc: 'Помыть посуду 100 раз', test: s => s.total >= 100 },
  { id: 'streak3', icon: '🔥', title: 'В ритме', desc: '3 недели подряд', test: s => s.bestStreak >= 3 },
  { id: 'streak8', icon: '⚡', title: 'Железная воля', desc: '8 недель подряд', test: s => s.bestStreak >= 8 },
  { id: 'double', icon: '✌️', title: 'Дубль', desc: 'Дважды за один день', test: s => s.maxPerDay >= 2 },
  { id: 'early', icon: '🌅', title: 'Ранняя пташка', desc: 'Помыть посуду до 8 утра', test: s => s.early },
  { id: 'late', icon: '🦉', title: 'Ночная смена', desc: 'Помыть посуду после 23:00', test: s => s.late },
  { id: 'weekend', icon: '🏖️', title: 'Герой выходных', desc: '5 раз в выходные', test: s => s.weekend >= 5 },
  { id: 'champion', icon: '👑', title: 'Чемпион месяца', desc: 'Лидер прошлого месяца', test: s => s.champion },
]

// ---- formatting (ru) ----
export const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
}
export const times = n => `${n} ${plural(n, 'раз', 'раза', 'раз')}`
export const fmtTime = d => new Date(d).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
export const fmtDate = (d, o = { day: 'numeric', month: 'long' }) => new Date(d).toLocaleDateString('ru-RU', o)

export function relDay(d, now = new Date()) {
  const diff = dayIdx(now) - dayIdx(d)
  if (diff === 0) return 'Сегодня'
  if (diff === 1) return 'Вчера'
  return fmtDate(d, { day: 'numeric', month: 'long', ...(new Date(d).getFullYear() !== now.getFullYear() && { year: 'numeric' }), weekday: 'short' })
}

export function rel(d, now = new Date()) {
  if (!d) return 'ещё не мыл(а)'
  const diff = dayIdx(now) - dayIdx(d)
  if (diff <= 1) return `${relDay(d, now).toLowerCase()} в ${fmtTime(d)}`
  if (diff < 7) return `${diff} ${plural(diff, 'день', 'дня', 'дней')} назад`
  return fmtDate(d)
}
