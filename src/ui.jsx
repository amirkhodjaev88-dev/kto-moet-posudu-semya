import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useData, getState, addEntry, removeEntry, updateEntry, addMember, updateMember } from './store.js'
import { nextUp, fmtTime, dayKey, dayIdx, relDay } from './logic.js'

export const AppCtx = createContext({})
export const useApp = () => useContext(AppCtx)

const ICONS = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>,
  history: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  chart: <><path d="M3 21h18" /><path d="M6 17v-6M12 17V5M18 17v-9" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  bell: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  flame: <path d="M12 21c-3.9 0-7-2.7-7-6.5 0-3.3 2.4-5.2 3.6-7.8.4 1.8 1.4 3 2.6 3.5C11 6.8 12.4 4.3 15 3c-.3 2.9 4 5.6 4 11 0 4-3.1 7-7 7z" />,
  cloud: <path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18z" />,
  device: <><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M11 18h2" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
}
export const Icon = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
)

export const COLORS = ['#2563eb', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#14b8a6', '#64748b']
export const EMOJI = ['🙂', '😎', '🦊', '🐼', '🐱', '🐶', '🦁', '🐸', '🐵', '🦄', '🐻', '🐰', '🐯', '🐨', '🐧', '⭐']

export const Avatar = ({ m, size = 44 }) => (
  <span className="avatar" style={{ '--c': m?.color ?? '#94a3b8', width: size, height: size, fontSize: size * 0.5 }}>
    {m?.photo ? <img src={m.photo} alt="" /> : m?.emoji ?? '?'}
  </span>
)

export function Modal({ open, onClose, title, children }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onClick={e => e.target === ref.current && onClose()}>
      {open && (
        <div className="modal-body">
          <header className="modal-head">
            <h2>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Закрыть"><Icon name="x" /></button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  )
}

export const Segmented = ({ value, onChange, options }) => (
  <div className="seg" role="tablist">
    {options.map(([v, label]) => (
      <button key={v} role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
    ))}
  </div>
)

export const Empty = ({ icon = '🍽️', title, text, children }) => (
  <div className="empty"><div className="empty-icon">{icon}</div><h3>{title}</h3>{text && <p>{text}</p>}{children}</div>
)

// ---- toasts ----
let toasts = []
const tsubs = new Set()
const tset = t => { toasts = t; tsubs.forEach(f => f()) }
const dismiss = id => tset(toasts.filter(t => t.id !== id))
export function toast(text, { sub, action, error, duration = 4500 } = {}) {
  const id = Math.random()
  tset([...toasts.slice(-2), { id, text, sub, action, error }])
  setTimeout(() => dismiss(id), duration)
}
export const toastError = e => toast(e.message || 'Что-то пошло не так', { error: true, duration: 6000 })

export function Toaster() {
  const list = useSyncExternalStore(f => (tsubs.add(f), () => tsubs.delete(f)), () => toasts)
  return (
    <div className="toaster" aria-live="polite">
      {list.map(t => (
        <div key={t.id} className={'toast' + (t.error ? ' error' : '')}>
          <div><strong>{t.text}</strong>{t.sub && <span>{t.sub}</span>}</div>
          {t.action && <button onClick={() => { dismiss(t.id); t.action.run() }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  )
}

// ---- "Я помыл посуду" ----
export function MarkSheet({ open, onClose }) {
  const { members } = useData()
  const [who, setWho] = useState(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open) return
    const me = localStorage.getItem('dishes:me')
    setWho(members.some(m => m.id === me) ? me : members.length === 1 ? members[0].id : null)
    setComment('')
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    setBusy(true)
    try {
      const row = await addEntry({ member_id: who, comment: comment.trim().slice(0, 300) || null })
      localStorage.setItem('dishes:me', who)
      onClose()
      const { members: ms, entries } = getState()
      const m = ms.find(x => x.id === who), next = nextUp(ms, entries)
      toast(`Спасибо, ${m.name}! Записано в ${fmtTime(row.done_at)}`, {
        sub: next && next.id !== who ? `Следующим моет ${next.name}` : undefined,
        duration: 10000,
        action: { label: 'Отменить', run: () => removeEntry(row.id).then(() => toast('Отметка отменена'), toastError) },
      })
    } catch (e) { toastError(e) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Кто помыл посуду?">
      <div className="pick-grid">
        {members.map(m => (
          <button key={m.id} className={'pick' + (who === m.id ? ' on' : '')} onClick={() => setWho(m.id)} aria-pressed={who === m.id}>
            <Avatar m={m} size={56} /><span>{m.name}</span>
            {who === m.id && <i className="pick-check"><Icon name="check" size={14} /></i>}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Комментарий <em>необязательно</em></span>
        <input value={comment} onChange={e => setComment(e.target.value)} maxLength={300} placeholder="Например: после ужина, плюс кастрюли" />
      </label>
      <button className="btn primary big" disabled={!who || busy} onClick={submit}>
        <Icon name="check" /> {busy ? 'Сохраняю…' : who ? 'Подтвердить' : 'Выберите себя'}
      </button>
      <p className="hint center">Дата и время сохранятся автоматически</p>
    </Modal>
  )
}

const toLocalInput = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16) }

export function EntryEditor({ entry, onClose }) {
  const { members } = useData()
  const [f, setF] = useState(null)
  useEffect(() => { entry && setF({ member_id: entry.member_id, when: toLocalInput(entry.done_at), comment: entry.comment ?? '' }) }, [entry])
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function save() {
    const d = new Date(f.when)
    if (isNaN(d)) return toast('Укажите дату и время', { error: true })
    if (d > Date.now() + 60000) return toast('Нельзя отметить будущее время', { error: true })
    onClose()
    updateEntry(entry.id, { member_id: f.member_id, done_at: d.toISOString(), comment: f.comment.trim().slice(0, 300) || null })
      .then(() => toast('Запись исправлена'), toastError)
  }
  function del() {
    if (!confirm('Удалить эту запись?')) return
    onClose()
    removeEntry(entry.id).then(() => toast('Запись удалена'), toastError)
  }

  return (
    <Modal open={!!entry} onClose={onClose} title="Исправить запись">
      {f && <>
        <label className="field"><span>Кто мыл</span>
          <select value={f.member_id} onChange={set('member_id')}>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        </label>
        <label className="field"><span>Когда</span>
          <input type="datetime-local" value={f.when} max={toLocalInput(Date.now())} onChange={set('when')} />
        </label>
        <label className="field"><span>Комментарий</span>
          <input value={f.comment} maxLength={300} onChange={set('comment')} placeholder="Без комментария" />
        </label>
        <div className="row-btns">
          <button className="btn danger" onClick={del}><Icon name="trash" size={18} /> Удалить</button>
          <button className="btn primary" onClick={save}>Сохранить</button>
        </div>
      </>}
    </Modal>
  )
}

async function resizePhoto(file) {
  const img = await createImageBitmap(file)
  const s = 192, c = document.createElement('canvas')
  c.width = c.height = s
  const r = Math.max(s / img.width, s / img.height), w = img.width * r, h = img.height * r
  c.getContext('2d').drawImage(img, (s - w) / 2, (s - h) / 2, w, h)
  return c.toDataURL('image/jpeg', 0.82)
}

// member === 'new' to add, a member object to edit, null when closed
export function MemberEditor({ member, onClose }) {
  const [f, setF] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!member) return
    const n = getState().members.length
    setF(member === 'new' ? { name: '', emoji: EMOJI[n % EMOJI.length], color: COLORS[n % COLORS.length], photo: null } : { ...member })
  }, [member])

  async function pickPhoto(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try { setF({ ...f, photo: await resizePhoto(file) }) } catch { toast('Не удалось открыть это фото', { error: true }) }
  }
  async function save(e) {
    e.preventDefault()
    const name = f.name.trim().slice(0, 40)
    if (!name) return toast('Введите имя', { error: true })
    const data = { name, emoji: f.emoji, color: f.color, photo: f.photo }
    setBusy(true)
    try {
      member === 'new' ? await addMember(data) : await updateMember(member.id, data)
      onClose()
      toast(member === 'new' ? `${name} в семье!` : 'Сохранено')
    } catch (err) { toastError(err) } finally { setBusy(false) }
  }

  return (
    <Modal open={!!member} onClose={onClose} title={member === 'new' ? 'Новый участник' : 'Изменить участника'}>
      {f && (
        <form onSubmit={save}>
          <div className="editor-top">
            <label className="photo-pick" title="Загрузить фото">
              <Avatar m={f} size={84} />
              <span className="photo-badge"><Icon name="camera" size={16} /></span>
              <input type="file" accept="image/*" onChange={pickPhoto} hidden />
            </label>
            {f.photo && <button type="button" className="link" onClick={() => setF({ ...f, photo: null })}>Убрать фото</button>}
          </div>
          <label className="field"><span>Имя</span>
            <input autoFocus value={f.name} maxLength={40} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Например: Мама" />
          </label>
          {!f.photo && <div className="field"><span>Аватар</span>
            <div className="emoji-grid">{EMOJI.map(x => <button type="button" key={x} className={f.emoji === x ? 'on' : ''} onClick={() => setF({ ...f, emoji: x })}>{x}</button>)}</div>
          </div>}
          <div className="field"><span>Цвет</span>
            <div className="swatches">{COLORS.map(c => <button type="button" key={c} aria-label={c} className={f.color === c ? 'on' : ''} style={{ background: c }} onClick={() => setF({ ...f, color: c })} />)}</div>
          </div>
          <button className="btn primary big" disabled={busy}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
        </form>
      )}
    </Modal>
  )
}

export function EntryRow({ e, showName = true }) {
  const { members } = useData()
  const { editEntry } = useApp()
  const m = members.find(x => x.id === e.member_id)
  return (
    <button className="entry" onClick={() => editEntry(e)}>
      <Avatar m={m} size={40} />
      <span className="entry-main">
        <span className="entry-top">{showName && <b>{m?.name ?? 'Удалён'}</b>}<time>{fmtTime(e.done_at)}</time></span>
        {e.comment && <span className="entry-comment">{e.comment}</span>}
      </span>
      <span className="entry-edit" aria-label="Исправить"><Icon name="edit" size={16} /></span>
    </button>
  )
}

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
export function Calendar({ entries }) {
  const { members } = useData()
  const now = new Date()
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [picked, setPicked] = useState(dayKey(now))
  const byDay = {}
  entries.forEach(e => (byDay[dayKey(e.done_at)] ||= []).push(e))
  const blanks = (month.getDay() + 6) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const shift = n => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const color = id => members.find(m => m.id === id)?.color ?? '#94a3b8'
  const list = byDay[picked] ?? []

  return (
    <div className="calendar card">
      <div className="cal-head">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Предыдущий месяц"><Icon name="left" /></button>
        <h3>{MONTHS[month.getMonth()]} {month.getFullYear()}</h3>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Следующий месяц"><Icon name="right" /></button>
      </div>
      <div className="cal-grid">
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => <span key={d} className="cal-wd">{d}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={'b' + i} />)}
        {Array.from({ length: days }, (_, i) => {
          const d = new Date(month.getFullYear(), month.getMonth(), i + 1), k = dayKey(d), items = byDay[k] ?? []
          const cls = ['cal-day', items.length && 'has', k === picked && 'on', dayIdx(d) === dayIdx(now) && 'today', d > now && 'future'].filter(Boolean).join(' ')
          return (
            <button key={k} className={cls} onClick={() => setPicked(k)} aria-label={`${i + 1}: ${items.length}`}>
              <span>{i + 1}</span>
              <span className="dots">{items.slice(0, 4).map(e => <i key={e.id} style={{ background: color(e.member_id) }} />)}</span>
            </button>
          )
        })}
      </div>
      <div className="cal-list">
        <h4>{relDay(new Date(picked + 'T12:00'))}</h4>
        {list.length ? list.map(e => <EntryRow key={e.id} e={e} />) : <p className="muted small">В этот день посуду не мыли</p>}
      </div>
    </div>
  )
}
