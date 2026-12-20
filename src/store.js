// Data layer: Supabase when keys are set (synced between devices), otherwise this browser's localStorage.
// Every change is applied to the screen at once, then saved; if saving fails, data is reloaded and the error thrown.
import { createClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const sb = url && key ? createClient(url, key) : null
export const cloud = !!sb
const LS = 'dishes:data'

let state = { members: [], entries: [], loading: true, error: null }
const subs = new Set()
const emit = patch => { state = { ...state, ...patch }; subs.forEach(f => f()) }
export const getState = () => state
export const useData = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), getState)

export const ownIds = new Set() // entries added on this device: don't notify about them

// randomUUID needs https; the fallback covers opening the dev server over plain http on a phone
export const uuid = () => crypto.randomUUID?.() ??
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16))

const iso = v => new Date(v).toISOString()
const norm = (members, entries) => ({
  members: members.map(m => ({ ...m, created_at: iso(m.created_at) })).sort((a, b) => (a.created_at < b.created_at ? -1 : 1)),
  entries: entries.map(e => ({ ...e, done_at: iso(e.done_at) })).sort((a, b) => (a.done_at < b.done_at ? 1 : -1)),
})

async function fetchAll(table) {
  const out = []
  for (let i = 0; ; i += 1000) { // Supabase returns at most 1000 rows per request
    const { data, error } = await sb.from(table).select('*').order('id').range(i, i + 999)
    if (error) throw error
    out.push(...data)
    if (data.length < 1000) return out
  }
}

export async function load() {
  try {
    const d = sb
      ? { members: await fetchAll('members'), entries: await fetchAll('entries') }
      : JSON.parse(localStorage.getItem(LS) || '{"members":[],"entries":[]}')
    emit({ ...norm(d.members, d.entries), loading: false, error: null })
  } catch (e) {
    emit({ loading: false, error: e.message || String(e) })
  }
}

async function save(members, entries, remote) {
  emit(norm(members, entries))
  if (!sb) {
    try { localStorage.setItem(LS, JSON.stringify({ members: state.members, entries: state.entries })) }
    catch { load(); throw new Error('В памяти браузера не хватает места. Попробуйте фото поменьше.') }
    return
  }
  const { error } = await remote(sb)
  if (error) { load(); throw new Error(/fetch|network/i.test(error.message) ? 'Нет связи с сервером' : error.message) }
}

export async function addMember(m) {
  const row = { id: uuid(), created_at: iso(Date.now()), photo: null, ...m }
  await save([...state.members, row], state.entries, s => s.from('members').insert(row))
  return row
}
export const updateMember = (id, patch) =>
  save(state.members.map(m => (m.id === id ? { ...m, ...patch } : m)), state.entries, s => s.from('members').update(patch).eq('id', id))
export const removeMember = id => // entries go too (ON DELETE CASCADE in the database)
  save(state.members.filter(m => m.id !== id), state.entries.filter(e => e.member_id !== id), s => s.from('members').delete().eq('id', id))

export async function addEntry(e) {
  const row = { id: uuid(), done_at: iso(Date.now()), comment: null, ...e }
  ownIds.add(row.id)
  await save(state.members, [...state.entries, row], s => s.from('entries').insert(row))
  return row
}
export const updateEntry = (id, patch) =>
  save(state.members, state.entries.map(e => (e.id === id ? { ...e, ...patch } : e)), s => s.from('entries').update(patch).eq('id', id))
export const removeEntry = id =>
  save(state.members, state.entries.filter(e => e.id !== id), s => s.from('entries').delete().eq('id', id))

// Keep every device up to date
let timer
const reload = () => { clearTimeout(timer); timer = setTimeout(load, 250) }
if (sb) {
  sb.channel('family')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, reload)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entries' }, reload)
    .subscribe()
  setInterval(() => document.visibilityState === 'visible' && reload(), 60000) // safety net if realtime is off
} else {
  addEventListener('storage', e => e.key === LS && load()) // other tabs
}
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reload())
load()
