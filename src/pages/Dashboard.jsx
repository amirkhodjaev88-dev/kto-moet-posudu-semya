import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../store.js'
import { nextUp, memberStats, familyStats, rel, fmtDate, plural, times } from '../logic.js'
import { Avatar, Icon, EntryRow, Empty, useApp, toast } from '../ui.jsx'

function NotifyButton() {
  const [perm, setPerm] = useState(window.Notification?.permission)
  if (perm !== 'default') return null
  return (
    <button className="chip" onClick={() => Notification.requestPermission().then(p => { setPerm(p); p === 'granted' && toast('Уведомления включены') })}>
      <Icon name="bell" size={16} /> Уведомлять меня
    </button>
  )
}

export default function Dashboard() {
  const { members, entries } = useData()
  const { openMark } = useApp()
  const next = nextUp(members, entries)
  const last = entries[0]
  const lastM = last && members.find(m => m.id === last.member_id)
  const fam = familyStats(entries)
  const nextLast = entries.find(e => e.member_id === next?.id)?.done_at

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">{fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>Кто моет посуду?</h1>
        </div>
        <NotifyButton />
      </header>

      <section className="hero card">
        <div className="hero-next">
          <p className="label">Следующим моет</p>
          <div className="hero-person">
            <Avatar m={next} size={72} />
            <div>
              <h2>{next?.name}</h2>
              <p className="muted">{nextLast ? `последний раз ${rel(nextLast)}` : 'ещё ни разу не мыл(а)'}</p>
            </div>
          </div>
        </div>
        <button className="btn primary huge" onClick={openMark}><Icon name="check" size={26} /> Я помыл посуду</button>
        {last ? (
          <p className="hero-last">
            <Avatar m={lastM} size={22} /> Последним мыл(а) <b>{lastM?.name}</b> {rel(last.done_at)}
            {last.comment && <span className="muted"> · «{last.comment}»</span>}
          </p>
        ) : <p className="hero-last muted">Пока никто не отмечался — будьте первым!</p>}
      </section>

      <section className="kpis">
        <div className="kpi card"><span>Сегодня</span><b>{fam.today}</b></div>
        <div className="kpi card"><span>За неделю</span><b>{fam.week}</b></div>
        <div className="kpi card"><span>За месяц</span><b>{fam.month}</b></div>
        <div className="kpi card"><span>Семейная серия</span><b>{fam.streak}<small> {plural(fam.streak, 'день', 'дня', 'дней')}</small></b></div>
      </section>

      <div className="section-head"><h2>Семья</h2><Link to="/stats" className="link">Статистика →</Link></div>
      <section className="member-grid">
        {members.map(m => {
          const s = memberStats(m, entries)
          return (
            <Link key={m.id} to={`/family/${m.id}`} className={'member-card card' + (m.id === next?.id ? ' is-next' : '')} style={{ '--c': m.color }}>
              <div className="mc-top">
                <Avatar m={m} size={48} />
                <div className="mc-name"><b>{m.name}</b><span className="muted small">{rel(s.last)}</span></div>
                {s.streak > 1 && <span className="streak" title="Недель подряд"><Icon name="flame" size={14} />{s.streak}</span>}
              </div>
              <div className="mc-stats">
                <div><b>{s.week}</b><span>неделя</span></div>
                <div><b>{s.month}</b><span>месяц</span></div>
                <div><b>{s.total}</b><span>всего</span></div>
              </div>
              {m.id === next?.id && <span className="badge">Следующий</span>}
            </Link>
          )
        })}
      </section>

      <div className="section-head"><h2>Последние отметки</h2>{entries.length > 0 && <Link to="/history" className="link">Вся история →</Link>}</div>
      {entries.length ? (
        <section className="card list">{entries.slice(0, 5).map(e => <EntryRow key={e.id} e={e} />)}</section>
      ) : (
        <Empty title="Истории пока нет" text="Нажмите «Я помыл посуду» после мытья — запись появится здесь и у всей семьи." />
      )}
      <p className="hint center">Всего за всё время: {times(fam.total)}. Нажмите на запись, чтобы исправить или удалить её.</p>
    </>
  )
}
