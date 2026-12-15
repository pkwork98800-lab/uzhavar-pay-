import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, NavLink } from 'react-router-dom'
import {
  Header, Loading, useData, useCart, setCartQty, cartCount, inr,
  StatusPill, Stars, MapView, ChatBox, act, api, Ico, catImg, productImg, CAT_IMG, STORE_COVER
} from './shared.jsx'
import { useLang } from './i18n.jsx'

/* =============== Sidebar shell (Uzhavar Pay) =============== */
function Sidebar({ active, cartStore, count }) {
  const { t } = useLang()
  const items = [
    ['home', '/customer', 'home', t('home')],
    ['catalog', cartStore ? `/customer/store/${cartStore}` : '/customer', 'grid', t('catalog')],
    ['orders', '/customer/orders', 'receipt', t('orders')],
    ['cart', cartStore ? `/customer/checkout/${cartStore}` : '/customer', 'cart', t('cart')],
    ['profile', '/customer/orders', 'user', t('profile')],
  ]
  return (
    <aside className="sidebar">
      {items.map(([k, to, ico, label]) => (
        <NavLink key={k} to={to} className={({ isActive }) => 'side-item' + ((active === k || (active === 'catalog' && k === 'catalog')) ? ' on' : '')}>
          <Ico n={ico} s={19} c="currentColor" /> {label}
          {k === 'cart' && count > 0 && <span className="cnt">{count}</span>}
        </NavLink>
      ))}
      <div className="side-foot">
        <b>{t('saravanan')}</b>
        {t('welcomeBack')} · HSR Layout
      </div>
    </aside>
  )
}

function useCartTotal() {
  const [n, setN] = useState(0)
  const [store, setStore] = useState(null)
  useMemo(() => {
    let total = 0, st = null
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('uzhavar:cart:')) {
        try {
          const c = cartCount(JSON.parse(localStorage.getItem(k) || '{}'))
          if (c > 0 && !st) st = k.split(':').pop()
          total += c
        } catch { /* noop */ }
      }
    }
    setN(total); setStore(st)
  }, [])
  return [n, store]
}

/* =============== Product card =============== */
function ProdCard({ p, storeId, cart, step }) {
  const { t } = useLang()
  const qty = cart[p.id] || 0
  return (
    <div className={`prod-card${p.stock ? '' : ' oos'}`}>
      <img className="pimg" src={productImg(p)} alt={p.name} />
      <div className="prod-name">{p.name}</div>
      <div className="prod-unit">{p.unit}</div>
      <div className="prod-foot">
        <span className="prod-price">{inr(p.price)}</span>
        {!p.stock ? <span className="stock-tag">{t('outOfStock')}</span>
          : qty === 0
            ? <button className="add-btn" onClick={() => setCartQty(storeId, p.id, 1)}>{t('add')}</button>
            : <span className="stepper">
                <button onClick={() => step(p, -1)}>−</button>
                <span className="q">{qty}</span>
                <button onClick={() => step(p, 1)}>+</button>
              </span>}
      </div>
    </div>
  )
}

/* =============== Store list — Uzhavar Pay home =============== */
const CATS = ['Fruits & Vegetables', 'Dairy & Eggs', 'Bakery', 'Meat & Seafood',
  'Pantry', 'Snacks', 'Beverages', 'Frozen', 'Household', 'Personal Care']

export default function CustomerStores() {
  const data = useData()
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [count, cartStore] = useCartTotal()
  if (!data) return <><Header /><Loading /></>
  const stores = data.stores.filter(s =>
    s.name.toLowerCase().includes(q.toLowerCase()) || s.tagline.toLowerCase().includes(q.toLowerCase()))
  const homeStore = data.stores[0]
  const deals = data.products.filter(p => p.stock).slice(0, 12)
  const againIds = [...new Set(data.orders.filter(o => o.status === 'delivered')
    .flatMap(o => o.items.map(i => i.productId)))]
  const again = againIds.map(id => data.products.find(p => p.id === id)).filter(Boolean).slice(0, 10)
  const popular = data.products.filter(p => p.stock).slice(0, 8)
  const quickAdd = (p) => setCartQty(p.storeId, p.id, 1)

  return (
    <div className="page">
      <Header search={{ q, setQ }} />
      <div className="shell">
        <Sidebar active="home" cartStore={cartStore} count={count} />
        <main className="shell-main">
          <div className="hero-banner">
            <div className="hb-txt">
              <h1>{t('heroTitle')}</h1>
              <div className="hb-sub">{t('freeDelivery')} · {t('express')}</div>
              <Link className="hb-cta" to={`/customer/store/${homeStore.id}`}><Ico n="bolt" s={16} c="#fff" /> {t('shopDeals')}</Link>
            </div>
            <img className="hb-img" src="/cat/fruits-veg.jpg" alt="" />
          </div>

          <section className="home-sec">
            <div className="cat-circles">
              {['All', ...CATS].map(c => (
                <button key={c} className={`cat-circle${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
                  <img src={c === 'All' ? '/cat/pantry.jpg' : catImg(c)} alt="" />
                  <span>{t(c)}</span>
                  <span className="n">{data.products.filter(p => (c === 'All' || p.category === c) && p.stock).length} {t('items')}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="home-sec">
            <div className="row between"><h2>{t('popularProducts')}</h2>
              <Link to={`/customer/store/${homeStore.id}`} className="link-g">{t('view')} →</Link></div>
            <div className="hrow">
              {popular.map(p => (
                <div key={p.id} className="mini-card">
                  <img className="pimg" src={productImg(p)} alt={p.name} />
                  <div className="prod-name">{p.name}</div>
                  <div className="prod-unit">{p.unit}</div>
                  <div className="prod-foot">
                    <span className="prod-price">{inr(p.price)}</span>
                    <button className="add-btn" onClick={() => quickAdd(p)}>{t('add')}</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="home-sec">
            <h2>{t('shopByStore')}</h2>
            <div className="store-grid">
              {stores.map(s => (
                <Link key={s.id} to={`/customer/store/${s.id}`} className="store-card">
                  <div className="store-cover" style={{ backgroundImage: `url(${STORE_COVER[s.id]})` }} />
                  <div className="store-body">
                    <div className="row between"><h3>{s.name}</h3><Stars n={s.rating} /></div>
                    <div className="store-tag">{s.tagline}</div>
                    <div className="store-meta">
                      <span><Ico n="starF" s={13} c="#F59E0B" /> {s.rating} ({(s.reviews / 1000).toFixed(1)}k)</span>
                      <span><Ico n="scooter" s={14} c="#6b7a6e" /> {inr(s.deliveryFee)}</span>
                      <span><Ico n="clock" s={13} c="#6b7a6e" /> {s.etaMin}–{s.etaMax} min</span>
                    </div>
                  </div>
                </Link>
              ))}
              {!stores.length && <div className="empty">{t('noStores')} "{q}"</div>}
            </div>
          </section>

          {again.length > 0 && (
            <section className="home-sec">
              <h2 className="hico"><Ico n="refresh" s={19} c="#1f7a25" /> {t('buyAgain')}</h2>
              <div className="hrow">
                {again.map(p => (
                  <div key={p.id} className="mini-card">
                    <img className="pimg" src={productImg(p)} alt={p.name} />
                    <div className="prod-name">{p.name}</div>
                    <div className="prod-foot">
                      <span className="prod-price">{inr(p.price)}</span>
                      <button className="add-btn" onClick={() => quickAdd(p)}>{t('add')}</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="home-sec">
            <h2 className="hico"><Ico n="fire" s={19} c="#F59E0B" /> {t('dealsToday')}</h2>
            <div className="hrow">
              {deals.map((p, i) => (
                <div key={p.id} className="mini-card">
                  {i % 3 === 0 && <span className="ribbon">SALE</span>}
                  <img className="pimg" src={productImg(p)} alt={p.name} />
                  <div className="prod-name">{p.name}</div>
                  <div className="prod-unit">{p.unit}</div>
                  <div className="prod-foot">
                    <span className="prod-price">{inr(p.price)}</span>
                    <button className="add-btn" onClick={() => quickAdd(p)}>{t('add')}</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <footer className="ftr">{t('footer')}</footer>
        </main>
      </div>
    </div>
  )
}

/* =============== Catalog (store page) =============== */
export function CustomerStore() {
  const { id } = useParams()
  const data = useData()
  const { t } = useLang()
  const cart = useCart(id)
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('popular')
  const [count, cartStore] = useCartTotal()
  if (!data) return <><Header /><Loading /></>
  const store = data.stores.find(s => s.id === id)
  if (!store) return <div className="empty">{t('storeNotFound')}</div>
  const products = data.products.filter(p => p.storeId === id)
  const cats = ['All', ...new Set(products.map(p => p.category))]
  let shown = products.filter(p =>
    (cat === 'All' || p.category === cat) &&
    (!q || p.name.toLowerCase().includes(q.toLowerCase())))
  if (sort === 'low') shown = [...shown].sort((a, b) => a.price - b.price)
  if (sort === 'high') shown = [...shown].sort((a, b) => b.price - a.price)
  if (sort === 'name') shown = [...shown].sort((a, b) => a.name.localeCompare(b.name))
  const n = cartCount(cart)
  const sub = Object.entries(cart).reduce((s, [pid, qty]) => {
    const p = products.find(x => x.id === pid); return s + (p ? p.price * qty : 0)
  }, 0)
  const step = (p, d) => setCartQty(id, p.id, Math.max(0, (cart[p.id] || 0) + d))

  return (
    <div className="page">
      <Header search={{ q, setQ }} />
      <div className="shell">
        <Sidebar active="catalog" cartStore={cartStore} count={count} />
        <main className="shell-main">
          <div className="cat-head">
            <h1>{t('freshCatalog')}</h1>
            <div className="chips">
              {cats.map(c => (
                <button key={c} className={`chip-f${c === cat ? ' on' : ''}`} onClick={() => setCat(c)}>{t(c)}</button>
              ))}
            </div>
            <select className="sort-sel" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="popular">{t('sortBy')}: {t('popular')}</option>
              <option value="low">{t('priceLow')}</option>
              <option value="high">{t('priceHigh')}</option>
              <option value="name">{t('nameAZ')}</option>
            </select>
          </div>
          <div className="prod-grid">
            {shown.map(p => <ProdCard key={p.id} p={p} storeId={id} cart={cart} step={step} />)}
            {!shown.length && <div className="empty">{t('noProducts')}</div>}
          </div>
          <footer className="ftr">{t('footer')}</footer>
        </main>
      </div>
      {n > 0 && (
        <Link to={`/customer/checkout/${id}`} className="cart-float">
          <Ico n="cart" s={18} c="#fff" /> <span className="n">{n}</span> {t('items')}
          <span className="tot">{t('total')} {inr(sub)}</span>
        </Link>
      )}
    </div>
  )
}

/* =============== Checkout =============== */
function genSlots() {
  const out = []
  const now = new Date()
  const fmt = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  const mk = (base, h) => {
    const s = new Date(base); s.setHours(h, 0, 0, 0)
    const e = new Date(s); e.setHours(h + 1)
    const today = base.toDateString() === now.toDateString()
    return {
      date: today ? 'Today' : base.toLocaleDateString('en-IN', { weekday: 'short' }),
      label: `${fmt(s)} – ${fmt(e)}`, peak: h >= 17 && h < 20
    }
  }
  const start = now.getHours() + 2
  for (let h = start; h <= 21; h++) out.push(mk(now, h))
  const tm = new Date(now); tm.setDate(tm.getDate() + 1)
  for (let h = 8; h <= 20; h++) out.push(mk(tm, h))
  return out.slice(0, 12)
}

export function CustomerCheckout() {
  const { id } = useParams()
  const data = useData()
  const { t } = useLang()
  const nav = useNavigate()
  const cart = useCart(id)
  const [slot, setSlot] = useState(null)
  const [pay, setPay] = useState('UPI · ok@upi')
  const [tip, setTip] = useState(20)
  const [subDef, setSubDef] = useState('best')
  const [busy, setBusy] = useState(false)
  const slots = useMemo(genSlots, [])
  const [count, cartStore] = useCartTotal()

  if (!data) return <><Header /><Loading /></>
  const store = data.stores.find(s => s.id === id)
  const lines = Object.entries(cart).map(([pid, qty]) => ({ p: data.products.find(x => x.id === pid), qty })).filter(l => l.p)
  const sub = lines.reduce((s, l) => s + l.p.price * l.qty, 0)
  const delivery = (sub >= 699 ? 0 : store.deliveryFee) + (slot?.peak ? 20 : 0)
  const service = Math.round(sub * 0.05 * 100) / 100
  const tax = Math.round(sub * 0.08 * 100) / 100
  const total = sub + delivery + service + tax + tip
  const underMin = sub < store.minBasket

  const place = async () => {
    setBusy(true)
    try {
      const o = await api('/api/orders', {
        method: 'POST',
        body: {
          storeId: id,
          items: lines.map(l => ({
            productId: l.p.id, qty: l.qty,
            subPref: document.getElementById('sub-' + l.p.id)?.value || subDef
          })),
          slot, payment: pay === 'COD' ? 'Cash on delivery' : pay === 'Card' ? 'Card · •••• 4242' : 'UPI · ok@upi',
          tip, subDefault: subDef,
          address: { line: '221B Flat 402, HSR Layout, Bengaluru 560102', x: 82, y: 22 }
        }
      })
      localStorage.removeItem(`uzhavar:cart:${id}`)
      nav(`/customer/order/${o.id}`)
    } catch (e) { alert(t('couldNotPlace') + ' ' + e.message) }
    setBusy(false)
  }

  return (
    <div className="page">
      <Header sub={`${t('cart')} · ${store.name}`} />
      <div className="shell">
        <Sidebar active="cart" cartStore={cartStore} count={count} />
        <main className="shell-main">
          <div className="co-layout">
            <div>
              <div className="co-card">
                <h3 className="hico"><Ico n="cart" s={17} c="#1f7a25" /> {t('yourItems')} ({lines.length})</h3>
                <div className="co-items">
                  {lines.map(({ p, qty }) => (
                    <div key={p.id} style={{ paddingBottom: 9, borderBottom: '1px solid #f1f0ec' }}>
                      <div className="co-item">
                        <img className="ethumb" src={productImg(p)} alt={p.name} />
                        <span>{p.name} <span className="muted small">({p.unit})</span></span>
                        <span className="stepper" style={{ background: '#f1f0ec', color: '#1a1a17' }}>
                          <button style={{ color: '#1a1a17' }} onClick={() => setCartQty(id, p.id, qty - 1)}>−</button>
                          <span className="q">{qty}</span>
                          <button style={{ color: '#1a1a17' }} onClick={() => setCartQty(id, p.id, qty + 1)}>+</button>
                        </span>
                        <span className="p">{inr(p.price * qty)}</span>
                      </div>
                      <div className="sub-item-pick">
                        <span className="muted small">{t('ifOos')}</span>
                        <select id={`sub-${p.id}`} key={subDef + p.id} defaultValue={subDef}>
                          <option value="best">{t('bestMatch')}</option>
                          <option value="ask">{t('askMe')}</option>
                          <option value="none">{t('refundInstead')}</option>
                        </select>
                      </div>
                    </div>
                  ))}
                  {!lines.length && <div className="empty">{t('emptyCart')} — <Link to={`/customer/store/${id}`}>{t('backToStore')}</Link></div>}
                </div>
              </div>

              <div className="co-card">
                <h3 className="hico"><Ico n="clock" s={17} c="#1f7a25" /> {t('deliverySlot')}</h3>
                <div className="slot-grid">
                  {slots.map((s, i) => (
                    <button key={i} className={`slot${slot === s ? ' on' : ''}`} onClick={() => setSlot(s)}>
                      <span className="muted small">{s.date === 'Today' ? t('today') : s.date}</span>
                      <b>{s.label}</b>
                      {s.peak ? <span className="peak">{t('peak')} +{inr(20)}</span> : <span className="small muted">{t('standard')}</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="co-card">
                <h3 className="hico"><Ico n="refresh" s={17} c="#1f7a25" /> {t('oosTitle')}</h3>
                <div className="sub-pick">
                  {[['best', t('bestMatch'), t('subBest')],
                    ['ask', t('askMe'), t('subAsk')],
                    ['none', t('refundInstead'), t('subNone')]].map(([v, tt, d]) => (
                    <label key={v}>
                      <input type="radio" checked={subDef === v} onChange={() => setSubDef(v)} />
                      <span><b>{tt}</b><br /><span className="muted small">{d}</span></span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="co-card">
                <h3 className="hico"><Ico n="card" s={17} c="#1f7a25" /> {t('payment')}</h3>
                {[['UPI · ok@upi', 'UPI — Google Pay / PhonePe / Paytm'],
                  ['Card', 'Card •••• 4242 (Visa)'],
                  ['COD', 'Cash on delivery']].map(([v, tt]) => (
                  <button key={v} className={`pay-opt${pay === v ? ' on' : ''}`} onClick={() => setPay(v)}>{tt}</button>
                ))}
              </div>
            </div>

            <div>
              <div className="co-card">
                <h3 className="hico"><Ico n="pin" s={17} c="#1f7a25" /> {t('deliverTo')}</h3>
                <div className="addr-box">
                  <b>{t('saravanan')}</b><br />221B Flat 402, HSR Layout<br />Bengaluru 560102, Karnataka<br />
                  <span className="muted small">Gate code 402# · Leave at door if no answer</span>
                </div>
              </div>
              <div className="co-card">
                <h3 className="hico"><Ico n="sprout" s={17} c="#1f7a25" /> {t('tipShopper')}</h3>
                <div className="tip-row">
                  {[0, 20, 40, 60].map(tt => (
                    <button key={tt} className={`tip${tip === tt ? ' on' : ''}`} onClick={() => setTip(tt)}>{tt === 0 ? t('noTip') : inr(tt)}</button>
                  ))}
                </div>
                <div className="muted small" style={{ marginTop: 8 }}>{t('goesToShopper')}</div>
              </div>
              <div className="co-card">
                <h3>{t('orderSummary')}</h3>
                <div className="fee-row"><span>{t('itemsSubtotal')}</span><span>{inr(sub)}</span></div>
                <div className="fee-row"><span>{t('deliveryFee')}{slot?.peak ? ` (${t('peak')})` : ''}</span><span>{delivery ? inr(delivery) : t('free')}</span></div>
                <div className="fee-row"><span>{t('serviceFee')}</span><span>{inr(service)}</span></div>
                <div className="fee-row"><span>{t('tax')}</span><span>{inr(tax)}</span></div>
                <div className="fee-row"><span>{t('shopperTip')}</span><span>{inr(tip)}</span></div>
                <div className="fee-row total"><span>{t('total')}</span><span>{inr(total)}</span></div>
                {underMin && <div className="muted small" style={{ color: 'var(--red)', marginTop: 8 }}>
                  {t('minBasket')} {inr(store.minBasket)} — {t('addMore')} {inr(store.minBasket - sub)}.
                </div>}
                <button className="btn btn-block" style={{ marginTop: 14 }} disabled={!lines.length || !slot || underMin || busy}
                  onClick={place}>{busy ? t('placing') : `${t('placeOrder')} · ${inr(total)}`}</button>
                {!slot && <div className="muted small" style={{ textAlign: 'center', marginTop: 8 }}>{t('pickSlot')}</div>}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

/* =============== Live tracking =============== */
const STEP_OF = { placed: 0, shopping: 1, ready: 2, en_route: 3, delivered: 4, cancelled: 0 }
const STEP_KEYS = ['placed', 'shopping', 'ready', 'enRoute', 'delivered']

export function CustomerOrder() {
  const { id } = useParams()
  const data = useData()
  const { t } = useLang()
  const [rate, setRate] = useState(null)
  const [count, cartStore] = useCartTotal()
  if (!data) return <><Header /><Loading /></>
  const raw = data.orders.find(o => o.id === id)
  if (!raw) return <div className="empty">{t('orderNotFound')}</div>
  const store = data.stores.find(s => s.id === raw.storeId)
  const shopper = data.shoppers.find(s => s.id === raw.shopperId)
  const o = { ...raw, shopper }

  const headline = {
    placed: <><Ico n="search" s={20} c="#b45309" /> {t('findingShopper')}</>,
    shopping: <><Ico n="sprout" s={20} c="#0d5bd8" /> {shopper?.name || t('shopper')} {t('isShopping')}</>,
    ready: <><Ico n="box" s={20} c="#6d46c9" /> {t('packedHeading')}</>,
    en_route: <><Ico n="scooter" s={20} c="#f59e0b" /> {t('onTheWay')}</>,
    delivered: <><Ico n="checkC" s={20} c="#1f7a25" /> {t('deliveredEnjoy')}</>,
    cancelled: <><Ico n="x" s={20} c="#d93025" /> {t('orderCancelled')}</>,
  }[o.status]

  const proposeAction = (key, type) => act(o.id, 'customer', type, { key }).catch(e => alert(e.message))

  return (
    <div className="page">
      <Header sub={<>{t('orders')} {o.id} · {store?.name}</>} />
      <div className="shell">
        <Sidebar active="orders" cartStore={cartStore} count={count} />
        <main className="shell-main">
          <div className="track-layout">
            <div>
              <div className="track-banner">
                <div className="row between wrap">
                  <h2>{headline}</h2>
                  <StatusPill s={o.status} />
                </div>
                <div className="small muted" style={{ marginTop: 6 }}>
                  {o.slot.date} · {o.slot.label} · {o.address.line}
                </div>
                <div className="steps">
                  {STEP_KEYS.map((k, i) => (
                    <div key={k} className={`step${i < STEP_OF[o.status] ? ' done' : i === STEP_OF[o.status] ? ' on' : ''}`}>{t(k)}</div>
                  ))}
                </div>
              </div>

              {store && <div className="map-card"><MapView order={o} store={store} /></div>}

              <div className="item-list">
                <h3>{t('items')} ({o.items.length}) <span className="muted small">{t('liveFromAisles')}</span></h3>
                {o.items.map(it => (
                  <div key={it.key}>
                    <div className="item-row">
                      <img className="ethumb" src={productImg(data.products.find(x => x.id === it.productId) || it)} alt={it.name} />
                      <span><b>{it.name}</b> <span className="muted small">×{it.qty} · {it.unit}</span></span>
                      <span className="st">
                        {it.state === 'pending' && <span className="item-state">{t('inCart')}</span>}
                        {it.state === 'picked' && <span className="item-state picked">{t('picked')}</span>}
                        {it.state === 'oos_proposed' && <span className="item-state prop">{t('oos')}</span>}
                        {it.state === 'substituted' && <span className="item-state sub">{t('substituted')} {it.replacement?.name}</span>}
                        {it.state === 'refunded' && <span className="item-state ref">{t('refunded')}</span>}
                        <span className="bold">{inr(it.unitPrice * it.qty)}</span>
                      </span>
                    </div>
                    {it.state === 'oos_proposed' && (
                      <div className="sub-box">
                        <h4 className="hico"><Ico n="refresh" s={15} c="#c25700" /> {t('subProposed')} {it.name}</h4>
                        <div className="row">
                          <img className="ethumb" src={productImg(it.replacement)} alt={it.replacement?.name || "Replacement product"} />
                          <span><b>{it.replacement?.name}</b> — {inr(it.replacement?.unitPrice)} <span className="muted">({it.replacement?.unit})</span>
                            <br /><span className="small">{it.replacement?.unitPrice > it.unitPrice
                              ? `${t('chargedMore')} ${inr(it.replacement.unitPrice - it.unitPrice)} ${t('more')}` : t('sameOrLess')}</span>
                          </span>
                        </div>
                        <div className="sub-actions">
                          <button className="btn btn-sm" onClick={() => proposeAction(it.key, 'approve_sub')}>{t('approveReplacement')}</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => proposeAction(it.key, 'refund_instead')}>{t('refundInsteadBtn')}</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {o.status === 'delivered' && !o.rating && (
                <div className="co-card" style={{ marginTop: 16 }}>
                  <h3 className="hico"><Ico n="starF" s={17} c="#F59E0B" /> {t('rateDelivery')}</h3>
                  <div className="rate-row">
                    {[1, 2, 3, 4, 5].map(n => (
                      <span key={n} className={rate && n <= rate ? 'on' : ''} onClick={() => setRate(n)}><Ico n={rate && n <= rate ? 'starF' : 'star'} s={32} c={rate && n <= rate ? '#F59E0B' : '#d9d7cf'} /></span>
                    ))}
                  </div>
                  {rate && <button className="btn btn-sm" style={{ marginTop: 10 }}
                    onClick={() => act(o.id, 'customer', 'rate', { stars: rate })}>Submit {rate}★</button>}
                </div>
              )}
              {o.rating && <div className="co-card" style={{ marginTop: 16 }}><h3>{t('youRated')} {o.rating}★ — {t('thanksRated')}</h3></div>}
            </div>

            <aside>
              <div className="side-card">
                <h3 className="hico"><Ico n="receipt" s={17} c="#1f7a25" /> {t('receipt')}</h3>
                <div className="fee-row"><span>{t('items')}</span><span>{inr(o.itemsSubtotal)}</span></div>
                <div className="fee-row"><span>{t('deliveryFee')}</span><span>{o.fees.delivery ? inr(o.fees.delivery) : t('free')}</span></div>
                <div className="fee-row"><span>{t('serviceFee')}</span><span>{inr(o.fees.service)}</span></div>
                <div className="fee-row"><span>{t('tax')}</span><span>{inr(o.fees.tax)}</span></div>
                <div className="fee-row"><span>{t('shopperTip')}</span><span>{inr(o.fees.tip)}</span></div>
                <div className="fee-row total"><span>{t('total')}</span><span>{inr(o.total)}</span></div>
                <div className="muted small" style={{ marginTop: 8 }}>{t('paymentLabel')} {o.payment}</div>
                {o.proof && <div className="muted small">{t('proof')} {o.proof.type === 'otp' ? `${t('otp')} ${o.proof.value}` : t('doorPhoto')}</div>}
                {o.status === 'delivered' && (
                  <div className="tip-row" style={{ marginTop: 10 }}>
                    <span className="small muted" style={{ width: '100%' }}>{t('addTip')}</span>
                    {[20, 40, 60].map(tt => (
                      <button key={tt} className="tip" onClick={() => act(o.id, 'customer', 'set_tip', { amount: o.fees.tip + tt })}>+{inr(tt)}</button>
                    ))}
                  </div>
                )}
              </div>

              <div className="side-card">
                <h3 className="hico"><Ico n="calendar" s={17} c="#1f7a25" /> {t('timeline')}</h3>
                <div className="timeline">
                  {o.timeline.map((tt, i) => (
                    <div key={i} className="tl">
                      <span className="dot" />
                      <span>{tt.label}<br /><span className="when">{new Date(tt.t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</span></span>
                    </div>
                  ))}
                </div>
              </div>

              {(o.status === 'shopping' || o.status === 'ready' || o.status === 'en_route') && (
                <div style={{ marginBottom: 16 }}><ChatBox order={o} actor="customer" /></div>
              )}
              {['placed', 'shopping'].includes(o.status) && (
                <button className="btn btn-ghost btn-block" onClick={() => act(o.id, 'customer', 'cancel').catch(e => alert(e.message))}>
                  {t('cancelOrder')}
                </button>
              )}
            </aside>
          </div>
        </main>
      </div>
    </div>
  )
}

/* =============== History =============== */
export function CustomerOrders() {
  const data = useData()
  const { t } = useLang()
  const [count, cartStore] = useCartTotal()
  if (!data) return <><Header sub={t('orderHistory')} /><Loading /></>
  const orders = [...data.orders].sort((a, b) => b.createdAt - a.createdAt)
  return (
    <div className="page">
      <Header sub={t('orderHistory')} />
      <div className="shell">
        <Sidebar active="orders" cartStore={cartStore} count={count} />
        <main className="shell-main">
          <h2 className="sec-title">{t('yourOrders')}</h2>
          <div className="batch-list">
            {orders.map(o => {
              const store = data.stores.find(s => s.id === o.storeId)
              return (
                <Link key={o.id} to={`/customer/order/${o.id}`} className="batch-card" style={{ gridTemplateColumns: '1fr auto' }}>
                  <div>
                    <div className="batch-store">{store && <img className="sthumb sm" src={STORE_COVER[store.id]} alt="" />} {store?.name} <StatusPill s={o.status} /></div>
                    <div className="batch-meta">
                      <span>{o.id}</span><span>{o.items.length} {t('items')}</span>
                      <span>{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      {o.rating && <span><Ico n="starF" s={13} c="#F59E0B" /> {o.rating}</span>}
                    </div>
                  </div>
                  <div className="batch-pay"><span className="big" style={{ fontSize: 19 }}>{inr(o.total)}</span></div>
                </Link>
              )
            })}
          </div>
        </main>
      </div>
    </div>
  )
}
