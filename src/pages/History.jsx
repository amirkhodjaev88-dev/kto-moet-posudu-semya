import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useData } from '../store.js'
import { inPeriod, dayKey, relDay, times } from '../logic.js'
import { Avatar, Calendar, EntryRow, Empty, Icon, Segmented } from '../ui.jsx'

export default function History() {
  const { members, entries } = useData()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') ?? 'list'
  const [who, setWho] = useState(params.get('member') ?? 'all')
  const [period, setPeriod] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const byWho = entries.filter(e => who === 'all' || e.member_id === who)
  const list = byWho.filter(e => period === 'range'
    ? (!from || dayKey(e.done_at) >= from) && (!to || dayKey(e.done_at) <= to)
    : inPeriod(e.done_at, period))
  const groups = []
  list.forEach(e => { const k = dayKey(e.done_at); groups.at(-1)?.k === k ? groups.at(-1).items.push(e) : groups.push({ k, items: [e] }) })
  const filtered = who !== 'all' || period !== 'all'

  return (
    <>
      <header className="page-head">
        <div><p className="eyebrow">Все отметки семьи</p><h1>История</h1></div>
        <Segmented value={view} onChange={v => setParams(v === 'list' ? {} : { view: v })} options={[['list', <><Icon name="list" size={16} /> Список</>], ['calendar', <><Icon name="calendar" size={16} /> Календарь</>]]} />
      </header>

      <div className="filters">
        <div className="chips" role="group" aria-label="Участник">
          <button className={'chip' + (who === 'all' ? ' on' : '')} onClick={() => setWho('all')}>Все</button>
          {members.map(m => (
            <button key={m.id} className={'chip' + (who === m.id ? ' on' : '')} onClick={() => setWho(m.id)}><Avatar m={m} size={20} />{m.name}</button>
          ))}
        </div>
        {view === 'list' && <>
          <Segmented value={period} onChange={setPeriod} options={[['today', 'Сегодня'], ['week', 'Неделя'], ['month', 'Месяц'], ['all', 'Всё'], ['range', 'Даты']]} />
          {period === 'range' && (
            <div className="range">
              <label className="field"><span>С</span><input type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /></label>
              <label className="field"><span>По</span><input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></label>
            </div>
          )}
        </>}
      </div>

      {view === 'calendar' ? <Calendar entries={byWho} /> : list.length ? (
        <>
          <p className="muted small">Найдено: {times(list.length)}</p>
          {groups.map(g => (
            <section key={g.k} className="day-group">
              <h3>{relDay(g.items[0].done_at)} <span className="muted">· {g.items.length}</span></h3>
              <div className="card list">{g.items.map(e => <EntryRow key={e.id} e={e} />)}</div>
            </section>
          ))}
        </>
      ) : (
        <Empty icon="🔍" title={filtered ? 'Ничего не найдено' : 'Истории пока нет'} text={filtered ? 'Попробуйте изменить фильтры.' : 'Первая отметка появится здесь.'}>
          {filtered && <button className="btn" onClick={() => { setWho('all'); setPeriod('all') }}>Сбросить фильтры</button>}
        </Empty>
      )}
    </>
  )
}
