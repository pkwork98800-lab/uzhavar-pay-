import { useEffect, useState } from 'react'
import { useLang } from './i18n.jsx'
import { Header, Loading, useData, inr, StatusPill, api, Ico, STORE_COVER, catImg, productImg } from './shared.jsx'

const getStore = () => localStorage.getItem('uzhavar:store') || 's1'
const setStore = id => { localStorage.setItem('uzhavar:store', id); window.dispatchEvent(new Event('pickstore')) }

const COLS = [
  ['placed', 'Incoming', 'clock'], ['shopping', 'Shopping', 'bag'], ['ready', 'Ready', 'box'],
  ['en_route', 'En route', 'scooter'], ['delivered', 'Delivered', 'checkC']
]

export default function StorePortal() {
  const { t } = useLang()
  const data = useData()
  const [tab, setTab] = useState('orders')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [, force] = useState(0)
  useEffect(() => {
    const f = () => force(x => x + 1)
    window.addEventListener('pickstore', f)
    return () => window.removeEventListener('pickstore', f)
  }, [])

  if (!data) return <><Header sub="Store portal" /><Loading /></>
  const store = data.stores.find(s => s.id === getStore()) || data.stores[0]
  const orders = data.orders.filter(o => o.storeId === store.id)
  const products = data.products.filter(p => p.storeId === store.id)
  const cats = ['All', ...new Set(products.map(p => p.category))]
  const shown = products.filter(p => (cat === 'All' || p.category === cat) &&
    (!q || p.name.toLowerCase().includes(q.toLowerCase())))
  const delivered = orders.filter(o => o.status === 'delivered')
  const revenue = delivered.reduce((s, o) => s + o.total, 0)
  const itemsSold = delivered.reduce((s, o) => s + o.items.length, 0)
  const openCount = orders.filter(o => ['placed', 'shopping', 'ready', 'en_route'].includes(o.status)).length

  const patchProduct = (id, body) => api(`/api/products/${id}`, { method: 'PATCH', body })
  const patchStore = body => api(`/api/stores/${store.id}`, { method: 'PATCH', body })

  return (
    <div className="page">
      <Header sub={<><img className="sthumb" src={STORE_COVER[store.id]} alt="" /> {store.name} — {t('storePortal')}</>} />
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '20px 20px 0' }}>
        <div className="toolbar">
          <select className="select" value={store.id} onChange={e => setStore(e.target.value)}>
            {data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <span className={`badge${store.open ? '' : ' grey'}`}>{store.open ? 'OPEN for orders' : 'CLOSED'}</span>
          <button className="icon-btn" onClick={() => patchStore({ open: !store.open })}>
            {store.open ? 'Pause store' : 'Re-open store'}
          </button>
          <span className="muted small" style={{ marginLeft: 'auto' }}>Auto-synced with customer app in realtime</span>
        </div>

        <div className="kpi-grid">
          <div className="kpi"><div className="l">Live orders</div><div className="v">{openCount}</div></div>
          <div className="kpi"><div className="l">Orders total</div><div className="v">{orders.length}</div></div>
          <div className="kpi"><div className="l">Delivered revenue</div><div className="v">{inr(revenue)}</div></div>
          <div className="kpi"><div className="l">Items sold</div><div className="v">{itemsSold}</div></div>
          <div className="kpi"><div className="l">Catalog</div><div className="v">{products.filter(p => p.stock).length}/{products.length}</div></div>
        </div>

        <div className="tabs">
          {[['orders', 'Live orders', 'list'], ['catalog', 'Catalog', 'grid'], ['info', 'Store info', 'store']].map(([k, l, ico]) => (
            <button key={k} className={`tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}><Ico n={ico} s={15} /> {l}</button>
          ))}
        </div>

        {tab === 'orders' && (
          <div className="kanban">
            {COLS.map(([st, label, ico]) => {
              const list = orders.filter(o => o.status === st)
                .sort((a, b) => b.createdAt - a.createdAt).slice(0, st === 'delivered' ? 6 : 12)
              return (
                <div key={st} className="kcol">
                  <h4><Ico n={ico} s={14} c="#6b7a6e" /> {label}<span>{orders.filter(o => o.status === st).length}</span></h4>
                  {list.map(o => (
                    <div key={o.id} className="kcard">
                      <div className="row between"><span className="id">{o.id}</span><StatusPill s={o.status} /></div>
                      <div className="items">
                        {o.items.slice(0, 3).map(i => `${i.name} ×${i.qty}`).join(', ')}
                        {o.items.length > 3 ? ` +${o.items.length - 3}` : ''}
                      </div>
                      <div className="row between">
                        <span className="amt">{inr(o.total)}</span>
                        <span className="muted small">{o.slot.date} {o.slot.label}</span>
                      </div>
                    </div>
                  ))}
                  {!list.length && <div className="small muted" style={{ padding: 10 }}>—</div>}
                </div>
              )
            })}
          </div>
        )}

        {tab === 'catalog' && (
          <>
            <div className="toolbar">
              <input className="input" placeholder="Search catalog…" value={q} onChange={e => setQ(e.target.value)} />
              <select className="select" value={cat} onChange={e => setCat(e.target.value)}>
                {cats.map(c => <option key={c}>{c}</option>)}
              </select>
              <span className="muted small">{shown.length} products</span>
            </div>
            <table className="tbl">
              <thead><tr><th>Product</th><th>Category</th><th>Unit</th><th>Price (₹)</th><th>Availability</th></tr></thead>
              <tbody>
                {shown.map(p => (
                  <tr key={p.id}>
                    <td><b><img className="ethumb xs" src={productImg(p)} alt={p.name} /> {p.name}</b></td>
                    <td className="muted">{p.category}</td>
                    <td className="muted">{p.unit}</td>
                    <td>
                      <input className="price-in" type="number" defaultValue={p.price} key={p.price + p.id}
                        onBlur={e => { const v = +e.target.value; if (v > 0 && v !== p.price) patchProduct(p.id, { price: v }) }} />
                    </td>
                    <td>
                      <button className={`stock-toggle ${p.stock ? 'in' : 'out'}`}
                        onClick={() => patchProduct(p.id, { stock: !p.stock })}>
                        {p.stock ? '✓ In stock' : 'Out of stock'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small" style={{ marginTop: 10 }}>
              Price/stock edits propagate to the customer app instantly — an item switched off can't be ordered (that's how real out-of-stocks happen → substitutions).
            </p>
          </>
        )}

        {tab === 'info' && (
          <div className="grid2">
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Profile</h3>
              <div className="fee-row"><span>Name</span><b>{store.name}</b></div>
              <div className="fee-row"><span>Address</span><span>{store.address}</span></div>
              <div className="fee-row"><span>Rating</span><span><Ico n="starF" s={13} c="#F59E0B" /> {store.rating} ({(store.reviews / 1000).toFixed(1)}k)</span></div>
              <div className="fee-row"><span>Delivery fee</span><span>{inr(store.deliveryFee)}</span></div>
              <div className="fee-row"><span>Minimum basket</span><span>{inr(store.minBasket)}</span></div>
              <div className="fee-row"><span>Delivery radius</span><span>6 km · zones: HSR, Indiranagar, Koramangala</span></div>
            </div>
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Hours & operations</h3>
              <div className="fee-row"><span>Opening hours</span><b>{store.hours}</b></div>
              <div className="fee-row"><span>Staff on shift</span><span>2 pickers · 1 cashier</span></div>
              <div className="fee-row"><span>Picking app</span><span>connected ✓</span></div>
              <div className="fee-row"><span>Substitution policy</span><span>customer-approval required</span></div>
              <div className="fee-row"><span>POS sync</span><span className="muted">manual (demo)</span></div>
              <button className="btn btn-ghost btn-sm" style={{ marginTop: 10 }}
                onClick={() => alert('Hours editing is a demo stub — hours shown: ' + store.hours)}>Edit hours</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
