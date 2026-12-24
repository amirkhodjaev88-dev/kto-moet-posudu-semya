import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../store.js'
import { ranking, buckets, memberStats, inPeriod, fmtDate, fmtTime, rel, times } from '../logic.js'
import { Avatar, Empty, Segmented } from '../ui.jsx'

const PERIODS = [['week', 'Неделя'], ['month', 'Месяц'], ['all', 'Всё время']]
const MEDALS = ['🥇', '🥈', '🥉']

function Donut({ rows, total }) {
  let acc = 0
  const stops = rows.filter(r => r.count).map(r => `${r.m.color} ${(acc / total) * 360}deg ${((acc += r.count) / total) * 360}deg`)
  return (
    <div className="donut" style={{ background: `conic-gradient(${stops.join(',') || '#e8eaef 0 360deg'})` }}>
      <div><b>{total}</b><span>{times(total).split(' ')[1]}</span></div>
    </div>
  )
}

// Bar segments in each member's color, sized by their share of `list`
const Split = ({ list, members, style }) => (
  <div className="split" style={style}>
    {members.map(m => {
      const n = list.filter(e => e.member_id === m.id).length
      return n ? <i key={m.id} style={{ flex: n, background: m.color }} title={`${m.name}: ${n}`} /> : null
    })}
  </div>
)

function Trend({ entries, members, kind }) {
  const data = buckets(entries, kind, kind === 'week' ? 8 : 6)
  const max = Math.max(1, ...data.map(d => d.total))
  return (
    <div className="trend">
      {data.map((d, i) => (
        <div key={i} className="trend-col">
          <span className="trend-n">{d.total || ''}</span>
          <div className="trend-bar" style={{ height: `${(d.total / max) * 100}%` }}>
            {members.map(m => d.counts[m.id] ? <i key={m.id} style={{ flex: d.counts[m.id], background: m.color }} title={`${m.name}: ${d.counts[m.id]}`} /> : null)}
          </div>
          <span className="trend-label">{fmtDate(d.start, kind === 'week' ? { day: 'numeric', month: 'numeric' } : { month: 'short' })}</span>
        </div>
      ))}
    </div>
  )
}

function favoriteTime(list) {
  if (!list.length) return '—'
  const c = [0, 0, 0] // most common part of the day
  list.forEach(e => { const h = new Date(e.done_at).getHours(); c[h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : 2]++ })
  return ['утром', 'днём', 'вечером'][c.indexOf(Math.max(...c))]
}

function Compare({ members, entries }) {
  const [a, setA] = useState(members[0]?.id)
  const [b, setB] = useState(members[1]?.id)
  const A = members.find(m => m.id === a), B = members.find(m => m.id === b)
  if (!A || !B) return null
  const sa = memberStats(A, entries), sb = memberStats(B, entries)
  const firstWeek = list => list.length ? Math.max(1, Math.ceil((Date.now() - Date.parse(list.at(-1).done_at)) / 6048e5)) : 1
  const la = entries.filter(e => e.member_id === a), lb = entries.filter(e => e.member_id === b)
  const rows = [
    ['За неделю', sa.week, sb.week], ['За месяц', sa.month, sb.month], ['Всего', sa.total, sb.total],
    ['Серия недель', sa.streak, sb.streak], ['Лучшая серия', sa.bestStreak, sb.bestStreak],
    ['В среднем за неделю', +(sa.total / firstWeek(la)).toFixed(1), +(sb.total / firstWeek(lb)).toFixed(1)],
  ]
  const sel = (v, set) => <select value={v} onChange={e => set(e.target.value)}>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
  return (
    <div className="card compare">
      <div className="cmp-head">
        <div><Avatar m={A} size={44} />{sel(a, setA)}</div>
        <span className="muted">vs</span>
        <div><Avatar m={B} size={44} />{sel(b, setB)}</div>
      </div>
      {rows.map(([label, x, y]) => (
        <div key={label} className="cmp-row">
          <b className={x > y ? 'win' : ''}>{x}</b><span>{label}</span><b className={y > x ? 'win' : ''}>{y}</b>
        </div>
      ))}
      <div className="cmp-row"><b>{favoriteTime(la)}</b><span>Обычно моет</span><b>{favoriteTime(lb)}</b></div>
      <div className="cmp-row"><b className="small">{rel(sa.last)}</b><span>Последний раз</span><b className="small">{rel(sb.last)}</b></div>
    </div>
  )
}

export default function Stats() {
  const { members, entries } = useData()
  const [period, setPeriod] = useState('month')
  const rows = ranking(members, entries, period)
  const total = rows.reduce((s, r) => s + r.count, 0)
  const max = Math.max(1, rows[0]?.count ?? 0)
  const inP = entries.filter(e => inPeriod(e.done_at, period))
  const wd = [1, 2, 3, 4, 5, 6, 0].map(d => inP.filter(e => new Date(e.done_at).getDay() === d))
  const wdMax = Math.max(1, ...wd.map(l => l.length))
  const hourBuckets = [['Утро', h => h >= 5 && h < 12], ['День', h => h >= 12 && h < 17], ['Вечер', h => h >= 17 && h < 23], ['Ночь', h => h >= 23 || h < 5]]

  return (
    <>
      <header className="page-head">
        <div><p className="eyebrow">Кто молодец</p><h1>Статистика</h1></div>
        <Segmented value={period} onChange={setPeriod} options={PERIODS} />
      </header>

      {!entries.length ? <Empty icon="📊" title="Данных пока нет" text="Статистика появится после первых отметок." /> : <>
        <div className="stats-grid">
          <section className="card">
            <h3 className="card-title">Рейтинг</h3>
            {total === 0 && <p className="muted small">За этот период отметок нет.</p>}
            <ol className="ranking">
              {rows.map(r => (
                <li key={r.m.id}>
                  <span className="rank">{(p => (r.count && p < 3 ? MEDALS[p] : p + 1))(rows.findIndex(x => x.count === r.count))}</span>
                  <Link to={`/family/${r.m.id}`}><Avatar m={r.m} size={36} /></Link>
                  <div className="rank-body">
                    <div className="rank-top"><b>{r.m.name}</b><span>{r.count} <span className="muted">· {total ? Math.round((r.count / total) * 100) : 0}%</span></span></div>
                    <div className="bar"><i style={{ width: `${(r.count / max) * 100}%`, background: r.m.color }} /></div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="card share">
            <h3 className="card-title">Доля участия</h3>
            <Donut rows={rows} total={total} />
            <ul className="legend">{rows.map(r => <li key={r.m.id}><i style={{ background: r.m.color }} />{r.m.name}<b>{r.count}</b></li>)}</ul>
          </section>

          <section className="card wide">
            <h3 className="card-title">{period === 'all' ? 'По месяцам' : 'По неделям'}</h3>
            <Trend entries={entries} members={members} kind={period === 'all' ? 'month' : 'week'} />
          </section>

          <section className="card">
            <h3 className="card-title">По дням недели</h3>
            <div className="wd">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d, i) => (
                <div key={d}><div className="wd-bar"><Split list={wd[i]} members={members} style={{ height: `${(wd[i].length / wdMax) * 100}%` }} /></div><span>{d}</span><b>{wd[i].length}</b></div>
              ))}
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Время суток</h3>
            <ul className="tod">
              {hourBuckets.map(([label, f]) => {
                const list = inP.filter(e => f(new Date(e.done_at).getHours()))
                return <li key={label}><span>{label}</span><div className="bar"><Split list={list} members={members} style={{ width: `${inP.length ? (list.length / inP.length) * 100 : 0}%` }} /></div><b>{list.length}</b></li>
              })}
            </ul>
            {inP[0] && <p className="muted small">Последняя отметка в {fmtTime(inP[0].done_at)}</p>}
          </section>
        </div>

        {members.length > 1 && <>
          <div className="section-head"><h2>Сравнение</h2></div>
          <Compare members={members} entries={entries} />
        </>}
      </>}
    </>
  )
}
