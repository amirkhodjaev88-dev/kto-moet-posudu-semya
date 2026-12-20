import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData, removeMember } from '../store.js'
import { memberStats, rel, times } from '../logic.js'
import { Avatar, Icon, MemberEditor, toast, toastError } from '../ui.jsx'

export function confirmRemove(m, entries) {
  const n = entries.filter(e => e.member_id === m.id).length
  if (!confirm(`Удалить ${m.name}?${n ? ` Вместе с участником удалятся ${times(n)} из истории.` : ''}`)) return false
  removeMember(m.id).then(() => toast(`${m.name} удалён(а)`), toastError)
  return true
}

export default function Family() {
  const { members, entries } = useData()
  const [editing, setEditing] = useState(null)
  return (
    <>
      <header className="page-head">
        <div><p className="eyebrow">{members.length} в семье</p><h1>Семья</h1></div>
        <button className="btn primary" onClick={() => setEditing('new')}><Icon name="plus" /> Добавить</button>
      </header>
      <section className="card list">
        {members.map(m => {
          const s = memberStats(m, entries)
          return (
            <div key={m.id} className="fam-row">
              <Link to={`/family/${m.id}`} className="fam-main">
                <Avatar m={m} size={48} />
                <span><b>{m.name}</b><span className="muted small">{times(s.total)} · {rel(s.last)}</span></span>
              </Link>
              <button className="icon-btn" onClick={() => setEditing(m)} aria-label={`Изменить ${m.name}`}><Icon name="edit" size={18} /></button>
              <button className="icon-btn danger" onClick={() => confirmRemove(m, entries)} aria-label={`Удалить ${m.name}`}><Icon name="trash" size={18} /></button>
            </div>
          )
        })}
      </section>
      <p className="hint center">Нажмите на участника, чтобы увидеть личную статистику и награды.</p>
      <MemberEditor member={editing} onClose={() => setEditing(null)} />
    </>
  )
}
