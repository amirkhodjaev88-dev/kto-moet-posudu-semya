import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useData } from '../store.js'
import { memberStats, rel, plural, ACHIEVEMENTS, nextUp } from '../logic.js'
import { Avatar, Calendar, Icon, MemberEditor } from '../ui.jsx'
import { confirmRemove } from './Family.jsx'

export default function Member() {
  const { id } = useParams()
  const nav = useNavigate()
  const { members, entries } = useData()
  const [editing, setEditing] = useState(null)
  const m = members.find(x => x.id === id)
  if (!m) return <Navigate to="/family" />
  const s = memberStats(m, entries)
  const mine = entries.filter(e => e.member_id === id)
  const got = ACHIEVEMENTS.filter(a => a.test(s)).length
  const isNext = nextUp(members, entries)?.id === id

  return (
    <>
      <Link to="/family" className="back"><Icon name="left" size={18} /> Семья</Link>
      <header className="profile card" style={{ '--c': m.color }}>
        <Avatar m={m} size={88} />
        <div className="profile-info">
          <h1>{m.name}</h1>
          <p className="muted">Последний раз {rel(s.last)}{isNext && <span className="badge inline">Следующий</span>}</p>
        </div>
        <div className="profile-actions">
          <button className="icon-btn" onClick={() => setEditing(m)} aria-label="Изменить"><Icon name="edit" size={18} /></button>
          <button className="icon-btn danger" onClick={() => confirmRemove(m, entries) && nav('/family')} aria-label="Удалить"><Icon name="trash" size={18} /></button>
        </div>
      </header>

      <section className="kpis">
        <div className="kpi card"><span>За неделю</span><b>{s.week}</b></div>
        <div className="kpi card"><span>За месяц</span><b>{s.month}</b></div>
        <div className="kpi card"><span>Всего</span><b>{s.total}</b></div>
        <div className="kpi card"><span>Серия</span><b>{s.streak}<small> {plural(s.streak, 'неделя', 'недели', 'недель')}</small></b><em>рекорд: {s.bestStreak}</em></div>
      </section>

      <div className="section-head"><h2>Награды</h2><span className="muted">{got} из {ACHIEVEMENTS.length}</span></div>
      <section className="achievements">
        {ACHIEVEMENTS.map(a => {
          const ok = a.test(s)
          return (
            <div key={a.id} className={'ach card' + (ok ? ' ok' : '')} title={a.desc}>
              <span className="ach-icon">{a.icon}</span><b>{a.title}</b><span>{a.desc}</span>
            </div>
          )
        })}
      </section>

      <div className="section-head"><h2>Календарь</h2><Link className="link" to={`/history?member=${id}`}>История →</Link></div>
      <Calendar entries={mine} />
      <MemberEditor member={editing} onClose={() => setEditing(null)} />
    </>
  )
}
