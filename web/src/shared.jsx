import { useEffect, useState, useRef, useContext, createContext } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useLang, LangToggle } from './i18n.jsx'
import { PRODUCT_IMAGES } from './productImages.js'

/* ---------------- Auth context ---------------- */
export const AuthCtx = createContext({ user: null, token: null, login: () => {}, logout: () => {}, loading: true })

/* ---------------- API + realtime + auth ---------------- */
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const TOKEN_KEY = 'uzhavar:token'

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}
export function setToken(t) { try { localStorage.setItem(TOKEN_KEY, t) } catch {} }
export function clearToken() { try { localStorage.removeItem(TOKEN_KEY) } catch {} }

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const t = getToken()
    if (t) headers['Authorization'] = 'Bearer ' + t
  }
  const res = await fetch(API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401) clearToken()
    throw new Error(j.error || res.statusText)
  }
  return j
}

export const act = (orderId, actor, type, payload = {}) =>
  api(`/api/orders/${orderId}/action`, { method: 'POST', body: { actor, type, payload }, auth: true })

export function useLive() {
  const [v, setV] = useState(0)
  useEffect(() => {
    let es
    try {
      const token = getToken()
      const url = `${API_BASE}/events${token ? '?token=' + encodeURIComponent(token) : ''}`
      es = new EventSource(url)
      es.onmessage = () => setV(x => x + 1)
    } catch (e) { /* noop */ }
    return () => es && es.close()
  }, [])
  return v
}

export function useData() {
  const [data, setData] = useState(null)
  const v = useLive()
  useEffect(() => {
    api('/api/catalog/bootstrap', { auth: true }).then(setData).catch(console.error)
  }, [v])
  return data
}

export function useOrders() {
  const [orders, setOrders] = useState([])
  const { user } = useAuth()
  const v = useLive()
  useEffect(() => {
    if (!user) return
    api('/api/orders', { auth: true }).then(({ orders: os }) => setOrders(os || [])).catch(console.error)
  }, [v, user])
  return orders
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  return ctx
}

/* ---------------- money / cart ---------------- */
export const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

const cartKey = id => `uzhavar:cart:${id}`
export const getCart = id => { try { return JSON.parse(localStorage.getItem(cartKey(id)) || '{}') } catch { return {} } }
export function setCartQty(storeId, pid, qty) {
  const c = getCart(storeId)
  if (qty <= 0) delete c[pid]; else c[pid] = qty
  localStorage.setItem(cartKey(storeId), JSON.stringify(c))
  window.dispatchEvent(new Event('cart'))
}
export function useCart(storeId) {
  const [c, setC] = useState(getCart(storeId))
  useEffect(() => {
    const f = () => setC(getCart(storeId))
    window.addEventListener('cart', f)
    return () => window.removeEventListener('cart', f)
  }, [storeId])
  return c
}
export const cartCount = c => Object.values(c).reduce((s, q) => s + q, 0)

/* ---------------- UI atoms ---------------- */
const STATUS = {
  placed: ['placed', 'st-amber'], shopping: ['shopping', 'st-blue'],
  ready: ['ready', 'st-purple'], en_route: ['enRoute', 'st-orange'],
  delivered: ['delivered', 'st-green'], cancelled: ['cancelled', 'st-grey']
}
export function StatusPill({ s }) {
  const { t } = useLang()
  const [key, cls] = STATUS[s] || [s, 'st-grey']
  return <span className={`pill ${cls}`}>{t(key)}</span>
}

/* ---------------- premium SVG icon set (replaces emoji) ---------------- */
const ICONS = {
  search: <><circle cx="11" cy="11" r="7.5"/><line x1="21" y1="21" x2="16.4" y2="16.4"/></>,
  cart: <><circle cx="9.5" cy="20" r="1.4"/><circle cx="18.5" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.3L21.5 7H6.2"/></>,
  bag: <><path d="M6 2.5 3.5 6v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V6L18 2.5z"/><line x1="3.5" y1="6" x2="20.5" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></>,
  user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
  pin: <><path d="M21 10c0 7-9 12.5-9 12.5S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/>,
  starF: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/>,
  bolt: <polygon points="13 2 3.5 14 11.5 14 10 22 20.5 10 12.5 10"/>,
  refresh: <><path d="M21 4v6h-6"/><path d="M3 20v-6h6"/><path d="M4.5 9a8.5 8.5 0 0 1 14.2-3.2L21 8"/><path d="M19.5 15a8.5 8.5 0 0 1-14.2 3.2L3 16"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><polyline points="12 6.5 12 12 16 14"/></>,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.4a8.4 8.4 0 0 1-.9-3.9 8.4 8.4 0 0 1 8.4-8.4h.5a8.4 8.4 0 0 1 8.1 8.2z"/>,
  card: <><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/></>,
  phone: <rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/>,
  cash: <><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/></>,
  scooter: <><circle cx="6" cy="17" r="2.3"/><circle cx="18" cy="17" r="2.3"/><path d="M8.3 17h7.4"/><path d="M14.8 17 13.2 9.6H10.4"/><path d="M13.2 9.6h3.5l1.7 5"/><path d="M15.4 9.6 14.8 7h2.6"/></>,
  check: <polyline points="20 6 9 17 4 12"/>,
  checkC: <><path d="M21.8 11.1V12a9.8 9.8 0 1 1-5.8-8.9"/><polyline points="22 4.5 12 14.5 9.2 11.7"/></>,
  alert: <><path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13.5"/><line x1="12" y1="17" x2="12" y2="17.01"/></>,
  box: <><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/></>,
  store: <><path d="M4.6 9.5 6 4h12l1.4 5.5"/><path d="M4.6 9.5a2.5 2.5 0 0 0 4.8 0 2.5 2.5 0 0 0 4.8 0 2.5 2.5 0 0 0 4.8 0"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-5.5h5V21"/></>,
  chart: <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
  sliders: <><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1.5" y1="14" x2="6.5" y2="14"/><line x1="9.5" y1="8" x2="14.5" y2="8"/><line x1="17.5" y1="16" x2="22.5" y2="16"/></>,
  sprout: <><path d="M7 20.5h10"/><path d="M12 20.5c0-5.5 2.8-9.3 7.5-10.3-.9 5.6-3.9 8.8-7.5 10.3z"/><path d="M12 20.5c0-5.5-2.8-9.3-7.5-10.3.9 5.6 3.9 8.8 7.5 10.3z"/></>,
  camera: <><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2h3.2L9.5 3.5h5L16.8 6.5H20a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="3.6"/></>,
  key: <><circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.3-8.3"/><path d="m15.5 7.5 3 3"/><path d="m18.5 4.5 2 2"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.5"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10.5" x2="21" y2="10.5"/></>,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>,
  fire: <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>,
  eye: <><path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></>,
  send: <polygon points="22 2 15 22 11 13 2 9 22 2"/>,
  receipt: <><path d="M5 2.5v19l2-1.2 2 1.2 2-1.2 2 1.2 2-1.2 2 1.2v-19l-2 1.2-2-1.2-2 1.2-2-1.2-2 1.2z"/><line x1="8.5" y1="8" x2="15.5" y2="8"/><line x1="8.5" y1="12" x2="15.5" y2="12"/></>,
  gear: <><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></>,
  home: <><path d="M3 9.5 12 2.5l9 7V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 13 15 13 15 22"/></>,
  dollar: <><line x1="12" y1="2.5" x2="12" y2="21.5"/><path d="M16.5 6H9.8a3.3 3.3 0 0 0 0 6.6h4.4a3.3 3.3 0 0 1 0 6.6H7"/></>,
  x: <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
  nav: <polygon points="3 11 22 2 13 21 11 13 3 11"/>,
  info: <><circle cx="12" cy="12" r="9.5"/><line x1="12" y1="11" x2="12" y2="16.5"/><line x1="12" y1="7.5" x2="12" y2="7.51"/></>,
  shield: <path d="M12 21.5s7.5-3.7 7.5-9.3V5.4L12 2.5 4.5 5.4v6.8c0 5.6 7.5 9.3 7.5 9.3z"/>,
  list: <><line x1="8.5" y1="6.5" x2="21" y2="6.5"/><line x1="8.5" y1="12" x2="21" y2="12"/><line x1="8.5" y1="17.5" x2="21" y2="17.5"/><circle cx="4.2" cy="6.5" r="1.1"/><circle cx="4.2" cy="12" r="1.1"/><circle cx="4.2" cy="17.5" r="1.1"/></>,
  swap: <><polyline points="16 3 21 8 16 13"/><path d="M21 8H9a5 5 0 0 0-5 5"/><polyline points="8 21 3 16 8 11"/><path d="M3 16h12a5 5 0 0 0 5-5"/></>,
  wallet: <><path d="M20 12V7H5.5A2.5 2.5 0 0 1 5.5 2H19v5"/><path d="M3 5.5V19a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></>,
  leaf: <path d="M20.8 3.2C11.5 4 4.4 9.6 3.7 18c-.1 1.5 1 2.9 2.5 2.8C14.4 20 19.7 11.6 20.8 3.2z"/>,
  plus: <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
  grid: <><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></>,
  coffee: <><path d="M17 8h1.5a3.5 3.5 0 0 1 0 7H17"/><path d="M3 8h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><line x1="6.5" y1="2.5" x2="6.5" y2="5"/><line x1="10.5" y1="2.5" x2="10.5" y2="5"/><line x1="14" y1="2.5" x2="14" y2="5"/></>,
}
export function Ico({ n, s = 16, c = 'currentColor', w = 2 }) {
  const filled = n === 'starF' || n === 'leaf' || n === 'bolt'
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? c : 'none'}
      stroke={filled ? 'none' : c} strokeWidth={w} strokeLinecap="round"
      strokeLinejoin="round" aria-hidden
      style={{ flex: 'none', display: 'inline-block', verticalAlign: '-3px' }}>
      {ICONS[n]}
    </svg>
  )
}

/* category photography (10 premium shots) + store covers */
export const CAT_IMG = {
  'Fruits & Vegetables': '/cat/fruits-veg.jpg', 'Dairy & Eggs': '/cat/dairy-eggs.jpg',
  'Bakery': '/cat/bakery.jpg', 'Meat & Seafood': '/cat/meat-seafood.jpg',
  'Pantry': '/cat/pantry.jpg', 'Snacks': '/cat/snacks.jpg',
  'Beverages': '/cat/beverages.jpg', 'Frozen': '/cat/frozen.jpg',
  'Household': '/cat/household.jpg', 'Personal Care': '/cat/personal-care.jpg',
}
export const catImg = c => CAT_IMG[c] || '/cat/pantry.jpg'
export const productImg = p => PRODUCT_IMAGES[p?.name] || catImg(p?.category)
export const STORE_COVER = { s1: '/covers/freshmart.jpg' }

export function Stars({ n, size = 13 }) {
  const r = Math.round(n)
  return (
    <span className="stars" style={{ display: 'inline-flex', gap: 1.5, verticalAlign: '-2px' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ico key={i} n={i <= r ? 'starF' : 'star'} s={size} c={i <= r ? '#F59E0B' : '#d9d7cf'} />
      ))}
    </span>
  )
}

export function Logo({ size = 46 }) {
  return <img className="logo-img" src="/logo.png" alt="Uzhavar Pay" style={{ height: size }} />
}

const MODULES = [
  ['Customer', '/customer'], ['Shopper', '/shopper'], ['Store', '/store'], ['Admin', '/admin']
]
export function Header({ sub, search }) {
  const [count, setCount] = useState(0)
  const [cartStore, setCartStore] = useState(null)
  const { t } = useLang()
  useEffect(() => {
    const upd = () => {
      let n = 0, store = null
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith('uzhavar:cart:')) {
          try {
            const c = cartCount(JSON.parse(localStorage.getItem(k) || '{}'))
            if (c > 0 && !store) store = k.split(':').pop()
            n += c
          } catch { /* noop */ }
        }
      }
      setCount(n); setCartStore(store)
    }
    upd()
    window.addEventListener('cart', upd)
    window.addEventListener('storage', upd)
    return () => { window.removeEventListener('cart', upd); window.removeEventListener('storage', upd) }
  }, [])
  return (
    <>
      <div className="switcher">
        <span className="switcher-label">{t('modules')} →</span>
        {MODULES.map(([t2, to]) => (
          <NavLink key={to} to={to} className={({ isActive }) => 'sw' + (isActive ? ' on' : '')}>{t(t2.toLowerCase())}</NavLink>
        ))}
        <Link to="/" className="sw sw-home">⌂ {t('launcher')}</Link>
      </div>
      <header className="hdr">
        <Link to="/" className="hdr-brand"><Logo /></Link>
        {search ? (
          <div className="hdr-search">
            <Ico n="search" s={16} c="#6b7a6e" />
            <input placeholder={t('searchPlaceholder')} value={search.q} onChange={e => search.setQ(e.target.value)} />
          </div>
        ) : sub ? <div className="hdr-sub">{sub}</div> : null}
        <div className="hdr-right">
          <LangToggle />
          <Link to={cartStore ? `/customer/checkout/${cartStore}` : '/customer'} className="cart-chip">
            <Ico n="cart" s={15} c="#1f7a25" /> {t('cart')} {count > 0 && <b>{count}</b>}
          </Link>
          <span className="acc-chip"><Ico n="user" s={14} c="#1f7a25" /> {t('saravanan')}</span>
        </div>
      </header>
    </>
  )
}

/* ---------------- delivery map (self-drawn, no external tiles) ---------------- */
export function MapView({ order, store, h = 230 }) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (order.status !== 'en_route') return
    const i = setInterval(() => tick(x => x + 1), 400)
    return () => clearInterval(i)
  }, [order.status])
  const sx = store?.storeX ?? 20, sy = store?.storeY ?? 70
  const hx = order.address?.x ?? 82, hy = order.address?.y ?? 22
  let px = sx, py = sy, label = store?.name || 'Store'
  if (order.status === 'en_route' || order.status === 'delivered') {
    const p = order.status === 'delivered' ? 1
      : Math.min(1, (Date.now() - (order.enRouteAt || Date.now())) / 45000)
    px = sx + (hx - sx) * p; py = sy + (hy - sy) * p
    label = p >= 1 ? 'Delivered' : `On the way · ${Math.max(1, Math.round((1 - p) * 12))} min`
  }
  const road = (x1, y1, x2, y2, w = 6) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e6e3dc" strokeWidth={w} strokeLinecap="round" />
  return (
    <div className="mapwrap" style={{ height: h }}>
      <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" className="map">
        <rect width="100" height="75" fill="#f3f1ec" />
        <rect x="58" y="6" width="24" height="16" rx="3" fill="#dcefdc" />
        <rect x="6" y="40" width="18" height="14" rx="3" fill="#dcefdc" />
        {road(0, 55, 100, 55)} {road(0, 25, 100, 25)} {road(35, 0, 35, 75)} {road(70, 0, 70, 75)}
        {road(0, 12, 100, 12, 3)} {road(52, 0, 52, 75, 3)} {road(0, 68, 100, 68, 3)} {road(86, 0, 86, 75, 3)}
        <line x1={sx} y1={sy} x2={hx} y2={hy} stroke="#1f7a25" strokeWidth="1.4" strokeDasharray="3 2.4" opacity=".7" />
        <g className="pin">
          <circle cx={sx} cy={sy} r="4.6" fill="#1f7a25" />
          <g transform={`translate(${sx} ${sy})`} fill="#fff">
            <path d="M-2.8 -1.1 L-2.1 -3 H2.1 L2.8 -1.1 Z" />
            <rect x="-2.3" y="-1.1" width="4.6" height="3.5" rx=".4" />
            <rect x="-.6" y=".5" width="1.2" height="1.9" fill="#1f7a25" />
          </g>
          <text x={sx} y={sy + 9} fontSize="3.6" textAnchor="middle" fontWeight="700" fill="#0c3d1f">{store?.name || ''}</text>
        </g>
        <g className="pin">
          <circle cx={hx} cy={hy} r="4.6" fill="#f59e0b" />
          <g transform={`translate(${hx} ${hy})`} fill="#fff">
            <path d="M0 -3.2 L2.9 -0.6 H2 V2.6 H-2 V-0.6 H-2.9 Z" />
          </g>
          <text x={hx} y={hy + 9} fontSize="3.6" textAnchor="middle" fontWeight="700" fill="#0c3d1f">You</text>
        </g>
        {(order.status === 'en_route' || order.status === 'delivered') && (
          <g>
            <circle cx={px} cy={py} r="5.4" fill="#1f7a25" opacity=".22" />
            <circle cx={px} cy={py} r="4.2" fill="#fff" stroke="#1f7a25" strokeWidth="1.2" />
            <g transform={`translate(${px} ${py})`} stroke="#1f7a25" strokeWidth=".75" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="-1.7" cy="1.4" r=".95" fill="#1b5e36" stroke="none" />
              <circle cx="1.7" cy="1.4" r=".95" fill="#1b5e36" stroke="none" />
              <path d="M-.7 1.4 H.6 M1.7 1.4 L.6 -1.3 H-.9 M.6 -1.3 H1.9 L2.4 .5" />
            </g>
          </g>
        )}
      </svg>
      <div className="map-chip">{label}</div>
    </div>
  )
}

/* ---------------- chat ---------------- */
export function ChatBox({ order, actor, h = 170 }) {
  const { t } = useLang()
  const [text, setText] = useState('')
  const endRef = useRef(null)
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }) }, [order.chat?.length])
  const send = async e => {
    e.preventDefault()
    const t = text.trim(); if (!t) return
    setText('')
    await act(order.id, actor, 'chat', { text: t }).catch(console.error)
  }
  const other = actor === 'customer' ? 'shopper' : 'customer'
  const otherName = actor === 'customer'
    ? (order.shopper ? order.shopper.name : 'Shopper')
    : order.customerName
  return (
    <div className="chat" style={{ height: h }}>
      <div className="chat-hd"><Ico n="chat" s={14} c="#1f7a25" /> {t('chat')} · {otherName}</div>
      <div className="chat-body">
        {(order.chat || []).map((m, i) => (
          <div key={i} className={`bubble ${m.from === actor ? 'me' : 'them'}`}>
            <b>{m.from === actor ? 'You' : m.from === 'shopper' ? t('shopper') : t('customerApp')}:</b> {m.text}
          </div>
        ))}
        {!order.chat?.length && <div className="chat-empty">{t('sayHi')}</div>}
        <div ref={endRef} />
      </div>
      <form className="chat-in" onSubmit={send}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder={t('typeMsg')} />
        <button className="btn btn-sm" type="submit">{t('send')}</button>
      </form>
    </div>
  )
}

export function Loading() { return <div className="loading">Loading…</div> }
