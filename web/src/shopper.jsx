import { useEffect, useState } from 'react'
import { useLang } from './i18n.jsx'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Header, Loading, useData, useLive, inr, StatusPill, Stars,
  MapView, ChatBox, act, api, Ico, STORE_COVER, catImg, productImg
} from './shared.jsx'

const getMe = () => localStorage.getItem('uzhavar:shopper') || 'sh1'
const setMe = id => { localStorage.setItem('uzhavar:shopper', id); window.dispatchEvent(new Event('shopper')) }

const km = id => ((id.charCodeAt(id.length - 1) * 7) % 5) + 1.4
const estPay = o => Math.round(o.itemsSubtotal * 0.12 + 35 + km(o.id) * 6)

/* =============== Shopper home =============== */
export default function ShopperApp() {
  const data = useData()
  const { t } = useLang()
  const v = useLive()
  const [, force] = useState(0)
  useEffect(() => {
    const f = () => force(x => x + 1)
    window.addEventListener('shopper', f)
    return () => window.removeEventListener('shopper', f)
  }, [])
  if (!data) return <><Header sub="Shopper" /><Loading /></>
  const me = data.shoppers.find(s => s.id === getMe()) || data.shoppers[0]
  const open = data.orders.filter(o => o.status === 'placed' && !o.shopperId)
  const active = data.orders.filter(o => o.shopperId === me.id && o.status !== 'delivered' && o.status !== 'cancelled')
  const done = data.orders.filter(o => o.shopperId === me.id && o.status === 'delivered')
  const earnings = done.reduce((s, o) => s + estPay(o) + (o.fees.tip || 0), 0)

  const toggle = () =>
    api(`/api/shoppers/${me.id}`, { method: 'PATCH', body: { action: me.online ? 'offline' : 'online' } })

  const accept = async o => {
    try {
      await act(o.id, 'shopper', 'accept', { shopperId: me.id })
      location.href = `/shopper/order/${o.id}`
    } catch (e) { alert(e.message) }
  }

  return (
    <div className="page">
      <Header sub={<>Shopper app · {me.name}</>} />
      <div className="sh-top">
        <div className="sh-status">
          <div className="sh-avatar"><Ico n="user" s={26} c="#1f7a25" /></div>
          <div>
            <b style={{ fontSize: 17 }}>{me.name}</b>
            <div className="row small muted" style={{ marginTop: 4 }}>
              <Stars n={me.rating} /> <span>{me.rating} · {me.deliveries} deliveries · {me.vehicle}</span>
              <select className="select" style={{ padding: '4px 8px', fontSize: 12.5 }}
                value={me.id} onChange={e => setMe(e.target.value)}>
                {data.shoppers.filter(s => s.status === 'approved').map(s =>
                  <option key={s.id} value={s.id}>Switch: {s.name}</option>)}
              </select>
            </div>
          </div>
          <button className={`online-toggle${me.online ? ' on' : ''}`} onClick={toggle}>
            {me.online ? '● ' + t('online') : t('offline')}
          </button>
        </div>

        {me.online && (
          <div className="heat">
            <span className="heat-chip"><span className="dotc" style={{ background: '#e53935' }} />Uzhavar Pay — busy</span>
            <span className="heat-chip"><span className="dotc" style={{ background: '#fb8c00' }} />Uzhavar Pay — accepting orders</span>
            <span className="heat-chip"><span className="dotc" style={{ background: '#43a047' }} />Vegetable orders — live</span>
            <span className="heat-chip"><Ico n="nav" s={13} c="#1f7a25" /> Strong GPS · batches visible near stores</span>
          </div>
        )}

        {!me.online && (
          <div className="card" style={{ marginTop: 16, textAlign: 'center', padding: 40 }}>
            <div style={{ padding: 8 }}><Ico n="moon" s={42} c="#6b7a6e" /></div>
            <h3 style={{ margin: '10px 0 6px' }}>You're offline</h3>
            <p className="muted">Go online to see available batches near you. Nothing is ever penalized — accept what fits.</p>
            <button className="btn" style={{ marginTop: 14 }} onClick={toggle}>Go online</button>
          </div>
        )}

        {me.online && (
          <>
            <h3 className="sec-title" style={{ marginTop: 26 }}><Ico n="fire" s={19} c="#F59E0B" /> Open batches <span className="badge">{open.length}</span></h3>
            <div className="batch-list">
              {open.map(o => {
                const store = data.stores.find(s => s.id === o.storeId)
                return (
                  <div key={o.id} className="batch-card">
                    <div>
                      <div className="batch-store">{store && <img className="sthumb sm" src={STORE_COVER[store.id]} alt="" />} {store?.name}</div>
                      <div className="batch-meta">
                        <span><Ico n="bag" s={14} c="#6b7a6e" /> {o.items.length} items</span>
                        <span><Ico n="pin" s={14} c="#6b7a6e" /> {km(o.id)} km · {store?.address}</span>
                        <span><Ico n="clock" s={14} c="#6b7a6e" /> {o.slot.date} {o.slot.label}</span>
                        <span><Ico n="dollar" s={14} c="#6b7a6e" /> {inr(o.fees.tip)} tip</span>
                        <span className="badge amber">heavy pay eligible</span>
                      </div>
                      <div className="small muted" style={{ marginTop: 7 }}>
                        {o.items.slice(0, 5).map(i => `${i.name}`).join(' · ')}{o.items.length > 5 ? ` +${o.items.length - 5} more` : ''}
                      </div>
                    </div>
                    <div className="batch-pay">
                      <div className="big">₹{estPay(o)}</div>
                      <div className="small muted">batch pay + tip</div>
                      <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => accept(o)}>{t('accept')}</button>
                    </div>
                  </div>
                )
              })}
              {!open.length && <div className="empty">No open batches right now — hang tight</div>}
            </div>

            <h3 className="sec-title" style={{ marginTop: 26 }}><Ico n="box" s={19} c="#1f7a25" /> My active orders <span className="badge">{active.length}</span></h3>
            <div className="batch-list">
              {active.map(o => {
                const store = data.stores.find(s => s.id === o.storeId)
                const doneN = o.items.filter(i => ['picked', 'substituted', 'refunded'].includes(i.state)).length
                return (
                  <Link key={o.id} to={`/shopper/order/${o.id}`} className="batch-card">
                    <div>
                      <div className="batch-store">{store && <img className="sthumb sm" src={STORE_COVER[store.id]} alt="" />} {store?.name} <StatusPill s={o.status} /></div>
                      <div className="progress" style={{ width: 240 }}><i style={{ width: `${(doneN / o.items.length) * 100}%` }} /></div>
                      <div className="batch-meta"><span>{o.id}</span><span>{doneN}/{o.items.length} items resolved</span><span>{o.customerName} · HSR Layout</span></div>
                    </div>
                    <div className="batch-pay"><span className="big" style={{ fontSize: 19 }}>₹{estPay(o)}</span><br />
                      <span className="btn btn-sm" style={{ marginTop: 8 }}>Open →</span></div>
                  </Link>
                )
              })}
              {!active.length && <div className="empty">No active orders — accept a batch above.</div>}
            </div>

            <div className="earn-card">
              <div><div className="v">₹{earnings}</div><div className="l">EARNED TODAY ({done.length} orders)</div></div>
              <div><div className="v">{me.rating}</div><div className="l">SHOPPER RATING</div></div>
              <div><div className="v">{me.deliveries + done.length}</div><div className="l">LIFETIME DELIVERIES</div></div>
              <div><div className="v">2h ago</div><div className="l">LAST CASH-OUT</div></div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* =============== Active order (shopping + delivery) =============== */
export function ShopperOrder() {
  const { id } = useParams()
  const data = useData()
  const { t } = useLang()
  const nav = useNavigate()
  const [oosKey, setOosKey] = useState(null)
  const [proof, setProof] = useState('photo')
  const [otp, setOtp] = useState('')
  if (!data) return <><Header sub="Shopper" /><Loading /></>
  const raw = data.orders.find(o => o.id === id)
  if (!raw) return <div className="empty">Order not found</div>
  const store = data.stores.find(s => s.id === raw.storeId)
  const me = data.shoppers.find(s => s.id === raw.shopperId)
  const o = { ...raw, shopper: me }
  const resolved = o.items.filter(i => ['picked', 'substituted', 'refunded'].includes(i.state)).length
  const pending = o.items.length - resolved

  const doAct = (type, payload = {}) =>
    act(o.id, 'shopper', type, payload).then(() => setOosKey(null)).catch(e => alert(e.message))

  const suggestions = it => {
    const orig = data.products.find(p => p.id === it.productId)
    return data.products
      .filter(p => p.storeId === o.storeId && p.stock && p.id !== it.productId &&
        (!orig || p.category === orig.category))
      .sort((a, b) => Math.abs(a.price - it.unitPrice) - Math.abs(b.price - it.unitPrice))
      .slice(0, 4)
  }

  return (
    <div className="page">
      <Header sub={<>{o.id} · {store?.name}</>} />
      <div className="track-layout">
        <div>
          <div className="track-banner">
            <div className="row between wrap">
              <h2>{o.status === 'shopping' ? <><Ico n="bag" s={20} c="#1f7a25" /> Shopping for {o.customerName}</>
                : o.status === 'ready' ? <><Ico n="box" s={20} c="#6d46c9" /> Packed — head to checkout & deliver</>
                : o.status === 'en_route' ? <><Ico n="scooter" s={20} c="#f59e0b" /> Navigating to customer</> : <><Ico n="checkC" s={20} c="#1f7a25" /> Delivered</>}</h2>
              <StatusPill s={o.status} />
            </div>
            <div className="row between wrap" style={{ marginTop: 10 }}>
              <span className="small muted"><Ico n="pin" s={13} c="#6b7a6e" /> {store?.address} → {o.address.line}</span>
              <span className="small bold">{resolved}/{o.items.length} resolved{pending > 0 && ` · ${pending} pending`}</span>
            </div>
            <div className="progress"><i style={{ width: `${(resolved / o.items.length) * 100}%` }} /></div>
            <div className="row wrap" style={{ gap: 8 }}>
              {o.status === 'shopping' && (
                <button className="btn" disabled={pending > 0}
                  title={pending > 0 ? 'Resolve all items first' : ''}
                  onClick={() => doAct('checkout')}>Head to checkout ({resolved}/{o.items.length})</button>
              )}
              {o.status === 'ready' && <button className="btn" onClick={() => doAct('start_delivery')}>Start delivery →</button>}
              {o.status === 'en_route' && (
                <span className="small muted">Arriving at drop-off — confirm below.</span>
              )}
              <span className="small muted">Batch pay <b>₹{estPay(o)}</b> + tip <b>{inr(o.fees.tip)}</b></span>
            </div>
          </div>

          {(o.status === 'shopping' || o.status === 'ready') && (
            <div className="item-list">
              <h3><Ico n="cart" s={17} c="#1f7a25" /> Pick list <span className="muted small">— aisle order: ambient → chilled → frozen last</span></h3>
              {o.items.map(it => {
                const done = ['picked', 'substituted', 'refunded'].includes(it.state)
                const orig = data.products.find(p => p.id === it.productId)
                return (
                  <div key={it.key}>
                    <div className={`check-row${done ? ' done' : ''}`} style={{ padding: '12px 18px' }}>
                      <img className="ethumb" src={productImg(orig)} alt={orig?.name || "Product"} />
                      <span>
                        <span className="nm"><b>{it.name}</b></span>
                        <span className="muted small"> · {it.unit} · {orig?.category} · aisle {(it.productId.charCodeAt(it.productId.length - 1) % 9) + 1}</span>
                        <br />
                        {it.state === 'substituted' && <span className="item-state sub">↻ swapped → {it.replacement?.name}</span>}
                        {it.state === 'refunded' && <span className="item-state ref">↩ refunded</span>}
                        {it.state === 'oos_proposed' && <span className="item-state prop">waiting for customer</span>}
                      </span>
                      <span className="check-actions">
                        {it.state === 'pending' && <>
                          <button className="icon-btn ok" onClick={() => doAct('picked', { key: it.key })}>✓ Picked</button>
                          <button className="icon-btn warn" onClick={() => setOosKey(oosKey === it.key ? null : it.key)}>Out of stock</button>
                        </>}
                        {it.state === 'oos_proposed' &&
                          <button className="icon-btn ok" onClick={() => doAct('picked', { key: it.key })}>Found it after all</button>}
                        {it.state === 'picked' && <span className="item-state picked">✓ {inr(it.unitPrice * it.qty)}</span>}
                      </span>
                    </div>
                    {oosKey === it.key && (
                      <div className="oos-panel" style={{ margin: '0 18px 12px' }}>
                        <b className="small">Suggest a replacement for {it.name}:</b>
                        <div className="opts">
                          {suggestions(it).map(s => (
                            <button key={s.id} className="oos-opt"
                              onClick={() => doAct('propose_oos', { key: it.key, replacementId: s.id })}>
                              <img className="ethumb xs" src={productImg(s)} alt={s.name} /> {s.name} <b>{inr(s.price)}</b> <span className="muted small">{s.unit}</span>
                            </button>
                          ))}
                          {!suggestions(it).length && <span className="small muted">No same-category stock — ask customer for refund via chat.</span>}
                        </div>
                        <button className="icon-btn" onClick={() => setOosKey(null)}>Cancel</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {o.status === 'ready' && store && <div className="map-card" style={{ marginTop: 16 }}><MapView order={o} store={store} /></div>}

          {o.status === 'en_route' && (
            <div className="co-card" style={{ marginTop: 16 }}>
              <h3 className="hico"><Ico n="camera" s={17} c="#1f7a25" /> Proof of delivery</h3>
              <div className="row wrap" style={{ gap: 10, marginBottom: 12 }}>
                <button className={`tip${proof === 'photo' ? ' on' : ''}`} onClick={() => setProof('photo')}><Ico n="camera" s={14} c="#1f7a25" /> Photo at door</button>
                <button className={`tip${proof === 'otp' ? ' on' : ''}`} onClick={() => setProof('otp')}><Ico n="key" s={14} c="#1f7a25" /> OTP handoff</button>
              </div>
              {proof === 'otp'
                ? <div className="row"><input className="input" placeholder="4-digit OTP from customer" value={otp} onChange={e => setOtp(e.target.value)} maxLength={4} />
                    <button className="btn" disabled={otp.length !== 4} onClick={() => doAct('deliver', { proofType: 'otp', proofValue: otp })}>Confirm delivery</button></div>
                : <button className="btn" onClick={() => doAct('deliver', { proofType: 'photo', proofValue: 'doorstep-' + o.id + '.jpg' })}>
                    <Ico n="camera" s={16} c="#fff" /> Capture photo & mark delivered</button>}
              <div className="muted small" style={{ marginTop: 8 }}>Leave at door · gate code 402# · photo auto-attached to order</div>
            </div>
          )}

          {o.status === 'delivered' && (
            <div className="card" style={{ marginTop: 16, textAlign: 'center', padding: 34 }}>
              <div style={{ padding: 8 }}><Ico n="checkC" s={44} c="#1f7a25" /></div>
              <h3 style={{ margin: '8px 0' }}>Delivery complete — ₹{estPay(o)} + {inr(o.fees.tip)} tip earned</h3>
              <p className="muted">Proof: {o.proof?.type === 'otp' ? `OTP ${o.proof.value}` : 'doorstep photo'} · paid out next cycle</p>
              <Link className="btn" style={{ marginTop: 14 }} to="/shopper">← Back to batches</Link>
            </div>
          )}
        </div>

        <aside>
          <div className="side-card">
            <h3 className="hico"><Ico n="receipt" s={17} c="#1f7a25" /> Batch details</h3>
            <div className="fee-row"><span>Store</span><span>{store?.name}</span></div>
            <div className="fee-row"><span>Drop</span><span>HSR Layout · {km(o.id)} km</span></div>
            <div className="fee-row"><span>Slot</span><span>{o.slot.date} {o.slot.label}</span></div>
            <div className="fee-row"><span>Items</span><span>{o.items.length}</span></div>
            <div className="fee-row"><span>Batch pay</span><span>₹{estPay(o)}</span></div>
            <div className="fee-row"><span>Tip</span><span>{inr(o.fees.tip)}</span></div>
            <div className="fee-row total"><span>You earn</span><span>₹{estPay(o) + o.fees.tip}</span></div>
            <button className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 10 }} onClick={() => nav('/shopper')}>← All batches</button>
          </div>
          <div style={{ marginBottom: 16 }}><ChatBox order={o} actor="shopper" /></div>
          <div className="side-card">
            <h3 className="hico"><Ico n="calendar" s={17} c="#1f7a25" /> Timeline</h3>
            <div className="timeline">
              {o.timeline.map((t, i) => (
                <div key={i} className="tl"><span className="dot" />
                  <span>{t.label}<br /><span className="when">{new Date(t.t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</span></span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
