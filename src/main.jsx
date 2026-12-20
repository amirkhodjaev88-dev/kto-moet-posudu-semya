import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, NavLink, Route, Routes, Navigate, useLocation } from 'react-router-dom'
import { useData, load, cloud, ownIds, addMember, removeMember } from './store.js'
import { nextUp } from './logic.js'
import { AppCtx, Icon, Avatar, MarkSheet, EntryEditor, MemberEditor, Toaster, toast, toastError, COLORS, EMOJI } from './ui.jsx'
import Dashboard from './pages/Dashboard.jsx'
import History from './pages/History.jsx'
import Stats from './pages/Stats.jsx'
import Family from './pages/Family.jsx'
import Member from './pages/Member.jsx'
import './styles.css'

// Tell everyone when someone else marks the dishes (in-app toast + system notification if allowed)
function useRemoteNotify({ members, entries, loading }) {
  const seen = useRef(null)
  useEffect(() => {
    if (loading) return
    if (!seen.current) { seen.current = new Set(entries.map(e => e.id)); return }
    const fresh = entries.filter(e => !seen.current.has(e.id) && !ownIds.has(e.id))
    entries.forEach(e => seen.current.add(e.id))
    if (!fresh.length) return
    const m = members.find(x => x.id === fresh[0].member_id), next = nextUp(members, entries)
    if (!m) return
    const title = `${m.name} помыл(а) посуду 🍽️`, body = next ? `Следующим моет ${next.name}` : ''
    toast(title, { sub: body })
    if (window.Notification?.permission === 'granted' && document.visibilityState !== 'visible') {
      try { new Notification(title, { body, icon: 'icon-512.png' }) } catch { /* Android Chrome needs a service worker; toast is enough */ }
    }
  }, [entries]) // eslint-disable-line react-hooks/exhaustive-deps
}

function Onboarding({ onStart, onDone }) {
  const { members } = useData()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  async function add(e) {
    e.preventDefault()
    const n = name.trim().slice(0, 40)
    if (!n) return
    setName('')
    onStart()
    const i = members.length
    addMember({ name: n, emoji: EMOJI[i % EMOJI.length], color: COLORS[i % COLORS.length] }).catch(toastError)
  }
  return (
    <div className="onboarding">
      <div className="onb-card">
        <img src="icon.svg" alt="" width="64" height="64" />
        <h1>Кто моет посуду?</h1>
        <p>Добавьте всех, кто живёт с вами. Потом каждый сможет за пару секунд отметить, что помыл посуду.</p>
        <form onSubmit={add} className="onb-form">
          <input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="Имя: Мама, Папа, Аня…" autoFocus />
          <button className="btn primary" disabled={!name.trim()}><Icon name="plus" /> Добавить</button>
        </form>
        {members.length > 0 && (
          <ul className="onb-list">
            {members.map(m => (
              <li key={m.id}>
                <button className="onb-member" onClick={() => setEditing(m)}><Avatar m={m} size={36} /> {m.name}</button>
                <button className="icon-btn" aria-label={`Убрать ${m.name}`} onClick={() => removeMember(m.id).catch(toastError)}><Icon name="x" size={18} /></button>
              </li>
            ))}
          </ul>
        )}
        <button className="btn primary big" disabled={!members.length} onClick={onDone}>
          {members.length ? `Готово, нас ${members.length}` : 'Сначала добавьте участника'}
        </button>
        {!cloud && <p className="hint center">Сейчас данные хранятся только на этом устройстве. Подключите Supabase по инструкции из README, чтобы семья видела всё со своих телефонов.</p>}
      </div>
      <MemberEditor member={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

const NAV = [['/', 'home', 'Главная'], ['/history', 'history', 'История'], null, ['/stats', 'chart', 'Статистика'], ['/family', 'users', 'Семья']]

function App() {
  const data = useData()
  const [mark, setMark] = useState(false)
  const [entry, setEntry] = useState(null)
  const [setup, setSetup] = useState(() => !!localStorage.getItem('dishes:setup')) // this device is filling in the family
  const loc = useLocation()
  useRemoteNotify(data)
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])

  if (data.loading) return <div className="splash"><img src="icon.svg" alt="" width="56" /></div>
  if (data.error && !data.members.length) return (
    <div className="splash column">
      <h2>Не удалось загрузить данные</h2>
      <p className="muted">{data.error}</p>
      <button className="btn primary" onClick={load}>Попробовать снова</button>
    </div>
  )
  if (!data.members.length || setup) return (
    <Onboarding
      onStart={() => { localStorage.setItem('dishes:setup', '1'); setSetup(true) }}
      onDone={() => { localStorage.removeItem('dishes:setup'); setSetup(false) }}
    />
  )

  return (
    <AppCtx.Provider value={{ openMark: () => setMark(true), editEntry: setEntry }}>
      <div className="shell">
        <nav className="nav">
          <div className="brand"><img src="icon.svg" alt="" width="32" /> <span>Посуда</span></div>
          {NAV.map(n => n ? (
            <NavLink key={n[0]} to={n[0]} end={n[0] === '/'} className="nav-link">
              <Icon name={n[1]} size={22} /><span>{n[2]}</span>
            </NavLink>
          ) : (
            <button key="mark" className="nav-mark" onClick={() => setMark(true)} aria-label="Я помыл посуду">
              <Icon name="check" size={26} /><span>Я помыл посуду</span>
            </button>
          ))}
          <div className={'sync ' + (cloud ? 'ok' : '')} title={cloud ? 'Данные синхронизируются между устройствами' : 'Данные только на этом устройстве'}>
            <Icon name={cloud ? 'cloud' : 'device'} size={16} />{cloud ? 'Синхронизация' : 'Только это устройство'}
          </div>
        </nav>
        <main className="page" key={loc.pathname}>
          {data.error && <div className="banner">Нет связи с сервером — показаны последние данные. <button className="link" onClick={load}>Обновить</button></div>}
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/history" element={<History />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/family" element={<Family />} />
            <Route path="/family/:id" element={<Member />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
      <MarkSheet open={mark} onClose={() => setMark(false)} />
      <EntryEditor entry={entry} onClose={() => setEntry(null)} />
    </AppCtx.Provider>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter><App /><Toaster /></HashRouter>
  </StrictMode>,
)
