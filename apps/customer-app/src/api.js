// Shared API layer — set EXPO_PUBLIC_API_URL for device runs (e.g. http://192.168.1.5:8080)
export const BASE = process.env.EXPO_PUBLIC_API_URL || ''

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j.error || res.statusText)
  return j
}

export const act = (orderId, actor, type, payload = {}) =>
  api(`/api/orders/${orderId}/action`, { method: 'POST', body: { actor, type, payload } })

export function inr(n) {
  n = +n || 0
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2)
  const [i, d] = s.split('.')
  return '₹' + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '')
}

export const C = {
  green: '#1f7a25', greenDk: '#0c3d1f', greenDd: '#082e17', orange: '#f59e0b',
  ink: '#12291a', ink2: '#2c4636', grey: '#6b7a6e', line: '#e8ede8',
  bg: '#ffffff', bgSoft: '#f7faf7', card: '#fff',
  amber: '#b58500', blue: '#0d5bd8', red: '#d93025'
}

export const STATUS = {
  placed: ['placed', '#fdf3d7', '#b58500'],
  shopping: ['shopping', '#dbeafe', '#0d5bd8'],
  ready: ['ready', '#ece4fd', '#7b4bd8'],
  en_route: ['enRoute', '#fef3e2', '#c25708'],
  delivered: ['delivered', '#e6f3e4', '#1f7a25'],
  cancelled: ['cancelled', '#ececea', '#6b6b66']
}

export function genSlots() {
  const out = []
  const now = new Date()
  const fmt = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const mk = (base, h) => {
    const s = new Date(base); s.setHours(h, 0, 0, 0)
    const e = new Date(s); e.setHours(h + 1)
    const today = base.toDateString() === now.toDateString()
    return {
      date: today ? 'Today' : base.toLocaleDateString('en-US', { weekday: 'short' }),
      label: `${fmt(s)} – ${fmt(e)}`, peak: h >= 17 && h < 20
    }
  }
  for (let h = now.getHours() + 2; h <= 21; h++) out.push(mk(now, h))
  const tm = new Date(now); tm.setDate(tm.getDate() + 1)
  for (let h = 8; h <= 20; h++) out.push(mk(tm, h))
  return out.slice(0, 12)
}
