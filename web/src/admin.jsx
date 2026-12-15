import { Fragment, useMemo, useState } from 'react'
import { useLang } from './i18n.jsx'
import {
  Header, Loading, useData, useLive, inr, StatusPill, Stars, MapView, act, api, Ico, STORE_COVER
} from './shared.jsx'

const SECTIONS = [
  ['dash', 'Dashboard', 'chart'], ['orders', 'Orders', 'receipt'], ['dispatch', 'Dispatch', 'send'],
  ['shoppers', 'Shoppers', 'sprout'], ['stores', 'Stores', 'store'], ['system', 'System', 'gear']
]

export default function AdminConsole() {
  const { t } = useLang()
  const data = useData()
  const v = useLive()
  const [sec, setSec] = useState('dash')
  const [statusFilter, setStatusFilter] = useState('all')
  const [q, setQ] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [selDispatch, setSelDispatch] = useState(null)
  const [newShopper, setNewShopper] = useState({ name: '', phone: '' })

  const stats = useMemo(() => {
    if (!data) return null
    const delivered = data.orders.filter(o => o.status === 'delivered')
    const gmv = delivered.reduce((s, o) => s + o.total, 0)
    const items = data.orders.flatMap(o => o.items).filter(i => i.state !== 'pending')
    const subs = items.filter(i => i.state === 'substituted' || i.state === 'refunded')
    return {
      orders: data.orders.length, gmv,
      live: data.orders.filter(o => ['placed', 'shopping', 'ready', 'en_route'].includes(o.status)).length,
      online: data.shoppers.filter(s => s.online && s.status === 'approved').length,
      subRate: items.length ? Math.round((subs.length / items.length) * 100) : 0,
      fill: items.length ? Math.round(((items.length - subs.length) / items.length) * 100) : 100,
      onTime: 94
    }
  }, [data, v])

  if (!data) return <><Header sub="Admin console" /><Loading /></>

  const open = data.orders.filter(o => o.status === 'placed' && !o.shopperId)
  const orders = data.orders.filter(o =>
    (statusFilter === 'all' || o.status === statusFilter) &&
    (!q || o.id.toLowerCase().includes(q.toLowerCase())))
  const shopperAct = (id, action) => api(`/api/shoppers/${id}`, { method: 'PATCH', body: { action } })

  const doAction = (oid, type, payload = {}) =>
    act(oid, 'admin', type, payload).catch(e => alert(e.message))

  return (
    <div className="page">
      <Header sub={t('adminConsole')} />
      <div className="admin-layout">
        <nav className="side-nav">
          {SECTIONS.map(([k, l, ico]) => (
            <button key={k} className={`side-link${sec === k ? ' on' : ''}`} onClick={() => setSec(k)}><Ico n={ico} s={16} /> {l}</button>
          ))}
        </nav>

        <main>
          {/* ---------- Dashboard ---------- */}
          {sec === 'dash' && stats && (
            <>
              <h2 className="sec-title">Platform dashboard <span className="badge">live</span></h2>
              <div className="kpi-grid">
                <div className="kpi"><div className="l">Total orders</div><div className="v">{stats.orders}</div></div>
                <div className="kpi"><div className="l">Live orders</div><div className="v">{stats.live}</div></div>
                <div className="kpi"><div className="l">GMV (delivered)</div><div className="v">{inr(stats.gmv)}</div></div>
                <div className="kpi"><div className="l">Shoppers online</div><div className="v">{stats.online}/{data.shoppers.length}</div></div>
                <div className="kpi"><div className="l">On-time rate</div><div className="v">{stats.onTime}%</div></div>
                <div className="kpi"><div className="l">Fill rate</div><div className="v">{stats.fill}%</div></div>
                <div className="kpi"><div className="l">Substitution rate</div><div className="v">{stats.subRate}%</div></div>
                <div className="kpi"><div className="l">Stores live</div><div className="v">{data.stores.filter(s => s.open).length}/{data.stores.length}</div></div>
              </div>
              <div className="grid2">
                <div className="card">
                  <h3 style={{ marginBottom: 12 }}>Recent orders</h3>
                  <table className="tbl">
                    <thead><tr><th>Order</th><th>Store</th><th>Total</th><th>Status</th></tr></thead>
                    <tbody>
                      {[...data.orders].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6).map(o => (
                        <tr key={o.id}>
                          <td><b>{o.id}</b></td>
                          <td>{data.stores.find(s => s.id === o.storeId)?.name}</td>
                          <td>{inr(o.total)}</td>
                          <td><StatusPill s={o.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="card">
                  <h3 style={{ marginBottom: 12 }}>Needs attention</h3>
                  {!open.length && !data.shoppers.filter(s => s.status === 'pending').length &&
                    <div className="empty">Nothing pending — all clear</div>}
                  {open.map(o => (
                    <div key={o.id} className="fee-row">
                      <span><Ico n="clock" s={14} c="#6b7a6e" /> {o.id} — waiting for a shopper ({data.stores.find(s => s.id === o.storeId)?.name})</span>
                      <button className="btn btn-sm" onClick={() => setSec('dispatch')}>Dispatch →</button>
                    </div>
                  ))}
                  {data.shoppers.filter(s => s.status === 'pending').map(s => (
                    <div key={s.id} className="fee-row">
                      <span><Ico n="sprout" s={14} c="#6b7a6e" /> {s.name} — pending approval</span>
                      <button className="btn btn-sm" onClick={() => setSec('shoppers')}>Review →</button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ---------- Orders ---------- */}
          {sec === 'orders' && (
            <>
              <h2 className="sec-title">Order management</h2>
              <div className="toolbar">
                <input className="input" placeholder="Search order id…" value={q} onChange={e => setQ(e.target.value)} />
                <select className="select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  {['all', 'placed', 'shopping', 'ready', 'en_route', 'delivered', 'cancelled'].map(s =>
                    <option key={s} value={s}>{s}</option>)}
                </select>
                <span className="muted small">{orders.length} orders</span>
              </div>
              <table className="tbl">
                <thead><tr><th>Order</th><th>Store</th><th>Shopper</th><th>Items</th><th>Total</th><th>Status</th><th>Controls</th></tr></thead>
                <tbody>
                  {orders.map(o => {
                    const sh = data.shoppers.find(s => s.id === o.shopperId)
                    return (
                      <Fragment key={o.id}>
                        <tr>
                          <td><b>{o.id}</b><br /><span className="muted small">{new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></td>
                          <td>{data.stores.find(s => s.id === o.storeId)?.name}</td>
                          <td>{sh ? sh.name : <span className="muted">—</span>}</td>
                          <td>{o.items.length}</td>
                          <td><b>{inr(o.total)}</b>{o.refunded && <span className="badge amber" style={{ marginLeft: 6 }}>refunded</span>}</td>
                          <td><StatusPill s={o.status} /></td>
                          <td>
                            <div className="assign-row">
                              {(o.status === 'placed' || (o.status === 'shopping' && !o.shopperId)) && (
                                <select className="select" style={{ padding: '5px 8px', fontSize: 12.5 }} defaultValue=""
                                  onChange={e => e.target.value && doAction(o.id, 'assign', { shopperId: e.target.value })}>
                                  <option value="" disabled>Assign…</option>
                                  {data.shoppers.filter(s => s.status === 'approved').map(s =>
                                    <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                              )}
                              <button className="icon-btn" onClick={() => setExpanded(expanded === o.id ? null : o.id)}>
                                {expanded === o.id ? 'Hide' : 'Details'}
                              </button>
                              {['placed', 'shopping'].includes(o.status) &&
                                <button className="icon-btn warn" onClick={() => doAction(o.id, 'cancel')}>Cancel</button>}
                              {o.status === 'delivered' && !o.refunded &&
                                <button className="icon-btn" style={{ borderColor: '#f3c1bc', color: 'var(--red)' }}
                                  onClick={() => doAction(o.id, 'refund_order')}>Refund</button>}
                            </div>
                          </td>
                        </tr>
                        {expanded === o.id && (
                          <tr key={o.id + 'x'}>
                            <td colSpan={7} style={{ background: '#fafaf8' }}>
                              <div className="grid2">
                                <div>
                                  <b className="small">Items</b>
                                  <div className="tl-mini">
                                    {o.items.map(i => (
                                      <span key={i.key}>{i.name} ×{i.qty} — <b>{i.state}</b>
                                        {i.replacement && ` → ${i.replacement.name}`}</span>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <b className="small">Timeline</b>
                                  <div className="tl-mini">
                                    {o.timeline.map((t, i) => (
                                      <span key={i}>{new Date(t.t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} — {t.label}</span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                  {!orders.length && <tr><td colSpan={7} className="empty">No orders match</td></tr>}
                </tbody>
              </table>
            </>
          )}

          {/* ---------- Dispatch ---------- */}
          {sec === 'dispatch' && (
            <>
              <h2 className="sec-title">Dispatch board <span className="badge amber">{open.length} unassigned</span></h2>
              <div className="grid2" style={{ gridTemplateColumns: '1fr 1.2fr' }}>
                <div>
                  <div className="batch-list">
                    {open.map(o => (
                      <div key={o.id} className="batch-card" style={{ gridTemplateColumns: '1fr' }}>
                        <div>
                          <div className="batch-store">
                            {data.stores.find(s => s.id === o.storeId)?.name} · {o.id}
                            <StatusPill s={o.status} />
                            <button className="icon-btn" style={{ marginLeft: 'auto' }}
                              onClick={() => setSelDispatch(o.id)}>Map</button>
                          </div>
                          <div className="batch-meta">
                            <span>{o.items.length} items</span><span>{inr(o.total)}</span>
                            <span>{o.slot.date} {o.slot.label}</span>
                          </div>
                          <div className="assign-row" style={{ marginTop: 10 }}>
                            <span className="small muted">Assign:</span>
                            {data.shoppers.filter(s => s.status === 'approved').map(s => (
                              <button key={s.id} className="icon-btn ok"
                                disabled={!s.online}
                                title={s.online ? '' : 'Shopper offline'}
                                onClick={() => doAction(o.id, 'assign', { shopperId: s.id })}>
                                <Ico n="user" s={13} /> {s.name.split(' ')[0]} {s.online ? '●' : '○'}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                    {!open.length && <div className="empty">No unassigned orders</div>}
                  </div>
                  <div className="card" style={{ marginTop: 16 }}>
                    <h3 style={{ marginBottom: 10 }}>Shopper availability</h3>
                    {data.shoppers.map(s => (
                      <div key={s.id} className="fee-row">
                        <span><Ico n="user" s={14} c="#6b7a6e" /> {s.name} <Stars n={s.rating} /></span>
                        <span className={`badge${s.online && s.status === 'approved' ? '' : ' grey'}`}>
                          {s.status !== 'approved' ? s.status : s.online ? 'online' : 'offline'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  {(() => {
                    const sel = data.orders.find(o => o.id === (selDispatch || open[0]?.id))
                    if (!sel) return <div className="card empty">Select an order to see its route</div>
                    const store = data.stores.find(s => s.id === sel.storeId)
                    return (
                      <div className="map-card">
                        <MapView order={sel} store={store} h={320} />
                        <div className="row between" style={{ padding: '12px 16px' }}>
                          <span className="small"><b>{sel.id}</b> · {store?.name} → HSR Layout</span>
                          <span className="small muted">{sel.items.length} items · {inr(sel.total)}</span>
                        </div>
                      </div>
                    )
                  })()}
                </div>
              </div>
            </>
          )}

          {/* ---------- Shoppers ---------- */}
          {sec === 'shoppers' && (
            <>
              <h2 className="sec-title">Shopper workforce</h2>
              <div className="batch-list">
                {data.shoppers.map(s => (
                  <div key={s.id} className="shopper-card">
                    <div className="sh-avatar"><Ico n="user" s={26} c="#1f7a25" /></div>
                    <div style={{ minWidth: 180 }}>
                      <b>{s.name}</b>
                      <div className="meta"><Stars n={s.rating} /> {s.rating} · {s.deliveries} deliveries · {s.vehicle} · {s.phone}</div>
                    </div>
                    <span className={`badge${s.status === 'approved' ? '' : s.status === 'pending' ? ' amber' : ' grey'}`}>{s.status}</span>
                    <span className={`badge${s.online ? '' : ' grey'}`}>{s.online ? '● online' : 'offline'}</span>
                    <div className="assign-row" style={{ marginLeft: 'auto' }}>
                      {s.status === 'pending' && <button className="btn btn-sm" onClick={() => shopperAct(s.id, 'approve')}>Approve</button>}
                      {s.status === 'approved' && <>
                        <button className="icon-btn" onClick={() => shopperAct(s.id, s.online ? 'offline' : 'online')}>
                          {s.online ? 'Set offline' : 'Set online'}
                        </button>
                        <button className="icon-btn warn" onClick={() => shopperAct(s.id, 'suspend')}>Suspend</button>
                      </>}
                      {s.status === 'suspended' && <button className="btn btn-sm" onClick={() => shopperAct(s.id, 'approve')}>Reinstate</button>}
                    </div>
                  </div>
                ))}
              </div>
              <div className="card" style={{ marginTop: 16 }}>
                <h3 style={{ marginBottom: 10 }}>Onboard a new shopper</h3>
                <div className="row wrap">
                  <input className="input" placeholder="Full name" value={newShopper.name}
                    onChange={e => setNewShopper({ ...newShopper, name: e.target.value })} />
                  <input className="input" placeholder="Phone" value={newShopper.phone}
                    onChange={e => setNewShopper({ ...newShopper, phone: e.target.value })} />
                  <button className="btn btn-sm" disabled={!newShopper.name}
                    onClick={async () => {
                      await api('/api/shoppers', { method: 'POST', body: newShopper })
                      setNewShopper({ name: '', phone: '' })
                    }}>Send invite (goes to pending approval)</button>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>Real product: background check + document upload before approval.</p>
              </div>
            </>
          )}

          {/* ---------- Stores ---------- */}
          {sec === 'stores' && (
            <>
              <h2 className="sec-title">Stores on the platform</h2>
              <div className="batch-list">
                {data.stores.map(s => {
                  const so = data.orders.filter(o => o.storeId === s.id)
                  const rev = so.filter(o => o.status === 'delivered').reduce((a, o) => a + o.total, 0)
                  return (
                    <div key={s.id} className="shopper-card">
                      <div className="sh-avatar" style={{ backgroundImage: `url(${STORE_COVER[s.id]})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                      <div style={{ minWidth: 200 }}>
                        <b>{s.name}</b>
                        <div className="meta">{s.address} · {s.hours} · <Ico n="starF" s={12} c="#F59E0B" /> {s.rating}</div>
                      </div>
                      <span className={`badge${s.open ? '' : ' grey'}`}>{s.open ? 'accepting orders' : 'paused'}</span>
                      <div className="meta" style={{ minWidth: 220 }}>
                        {so.length} orders · {inr(rev)} revenue · fee {inr(s.deliveryFee)} · min {inr(s.minBasket)}
                      </div>
                      <div className="assign-row" style={{ marginLeft: 'auto' }}>
                        <button className="icon-btn" onClick={() => api(`/api/stores/${s.id}`, { method: 'PATCH', body: { open: !s.open } })}>
                          {s.open ? 'Pause' : 'Resume'}
                        </button>
                        <span className="badge grey">{data.products.filter(p => p.storeId === s.id && p.stock).length} SKUs live</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {/* ---------- System ---------- */}
          {sec === 'system' && (
            <>
              <h2 className="sec-title">System & demo controls</h2>
              <div className="grid2">
                <div className="card">
                  <h3 style={{ marginBottom: 10 }}>Platform configuration</h3>
                  <div className="fee-row"><span>Service fee</span><b>5% of items</b></div>
                  <div className="fee-row"><span>Tax</span><b>8%</b></div>
                  <div className="fee-row"><span>Free delivery threshold</span><b>{inr(699)}</b></div>
                  <div className="fee-row"><span>Peak slot surcharge</span><b>{inr(20)} (5–8 PM)</b></div>
                  <div className="fee-row"><span>Substitution policy</span><b>customer approval</b></div>
                  <div className="fee-row"><span>Realtime transport</span><b>SSE (EventSource)</b></div>
                  <div className="fee-row"><span>Modules</span><b>customer · shopper · store · admin</b></div>
                </div>
                <div className="card danger-zone">
                  <h3 style={{ marginBottom: 10 }}><Ico n="alert" s={16} c="#d93025" /> Danger zone</h3>
                  <p className="muted small" style={{ marginBottom: 12 }}>
                    Reset all demo data — orders, catalog edits, shoppers — back to the seed state.
                  </p>
                  <button className="btn btn-danger btn-sm"
                    onClick={() => { if (confirm('Reset the whole demo?')) api('/api/admin/reset', { method: 'POST' }) }}>
                    Reset demo data
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
