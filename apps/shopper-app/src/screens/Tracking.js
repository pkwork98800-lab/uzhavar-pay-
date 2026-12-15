import React, { useState, useEffect, useRef } from 'react'
import { View, Text, ScrollView, TouchableOpacity, TextInput, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native'
import { C, inr, act, STATUS } from '../api'

const STEPS = ['Placed', 'Shopping', 'Packed', 'En route', 'Delivered']
const STEP_IDX = { placed: 0, shopping: 1, ready: 2, en_route: 3, delivered: 4, cancelled: 0 }

function MapView({ order, store }) {
  const [prog, setProg] = useState(0)
  useEffect(() => {
    if (order.status !== 'en_route') { setProg(order.status === 'delivered' ? 1 : 0); return }
    const t = setInterval(() => {
      setProg(Math.min(1, (Date.now() - (order.enRouteAt || Date.now())) / 45000))
    }, 500)
    return () => clearInterval(t)
  }, [order.status, order.enRouteAt])
  const sx = store?.storeX ?? 20, sy = store?.storeY ?? 70
  const hx = order.address?.x ?? 82, hy = order.address?.y ?? 22
  const px = sx + (hx - sx) * prog, py = sy + (hy - sy) * prog
  const showRider = order.status === 'en_route' || order.status === 'delivered'
  return (
    <View style={m.wrap}>
      <View style={[m.pin, { left: `${sx}%`, top: `${sy}%` }]}>
        <View style={m.pinC}><Text style={{ fontSize: 16 }}>🏪</Text></View>
        <Text style={m.pinT}>{store?.name}</Text>
      </View>
      <View style={[m.pin, { left: `${hx}%`, top: `${hy}%` }]}>
        <View style={[m.pinC, { backgroundColor: C.carrot }]}><Text style={{ fontSize: 16 }}>🏠</Text></View>
        <Text style={m.pinT}>You</Text>
      </View>
      {showRider && (
        <View style={[m.rider, { left: `${px}%`, top: `${py}%` }]}>
          <Text style={{ fontSize: 17 }}>🛵</Text>
        </View>
      )}
      <View style={m.chip}>
        <Text style={m.chipT}>
          {order.status === 'en_route' ? `On the way · ${Math.max(1, Math.round((1 - prog) * 12))} min`
            : order.status === 'delivered' ? 'Delivered ✓' : `${store?.name} → you`}
        </Text>
      </View>
    </View>
  )
}

export default function Tracking({ data, nav, back, route }) {
  const raw = data.orders.find(o => o.id === route.orderId)
  const [rate, setRate] = useState(null)
  const [msg, setMsg] = useState('')
  const listRef = useRef(null)
  if (!raw) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>Order not found</Text></View>
  const store = data.stores.find(s => s.id === raw.storeId)
  const shopper = data.shoppers.find(s => s.id === raw.shopperId)
  const o = { ...raw, shopper }
  const idx = STEP_IDX[o.status]

  const headline = {
    placed: '🔍 Finding a shopper…', shopping: `${shopper?.emoji || '🧑‍🌾'} ${shopper?.name || 'Shopper'} is shopping`,
    ready: '📦 Packed & ready', en_route: '🛵 On the way!', delivered: '✅ Delivered!', cancelled: '❌ Cancelled'
  }[o.status]

  const doAct = (type, payload = {}) => act(o.id, 'customer', type, payload).catch(e => alert(e.message))

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.top}>
        <TouchableOpacity onPress={back} style={s.back}><Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>‹</Text></TouchableOpacity>
        <Text style={s.title}>Order {o.id}</Text>
        <View style={[s.pill, { backgroundColor: STATUS[o.status][1] }]}>
          <Text style={[s.pillT, { color: STATUS[o.status][2] }]}>{STATUS[o.status][0]}</Text>
        </View>
      </View>
      <ScrollView ref={listRef} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
        <View style={s.banner}>
          <Text style={s.headline}>{headline}</Text>
          <Text style={s.sub}>{o.slot.date} · {o.slot.label} · {o.address.line}</Text>
          <View style={s.steps}>
            {STEPS.map((l, i) => (
              <View key={l} style={s.stepWrap}>
                <View style={[s.dot, i <= idx && { backgroundColor: C.green }]} />
                <Text style={[s.stepT, i <= idx && { color: C.ink, fontWeight: '800' }]}>{l}</Text>
                {i < 4 && <View style={[s.line, i < idx && { backgroundColor: C.green }]} />}
              </View>
            ))}
          </View>
        </View>

        {store && <View style={s.mapCard}><MapView order={o} store={store} /></View>}

        <View style={s.card}>
          <Text style={s.h3}>Items ({o.items.length})</Text>
          {o.items.map(it => {
            const stMap = { pending: ['In cart', '#ececea', C.grey], picked: ['✓ Picked', '#dcf3dc', C.green], oos_proposed: ['⚠ OOS', '#fdf3d7', C.amber], substituted: ['↻ swapped', '#ffe9d6', '#c25708'], refunded: ['↩ refunded', '#fde8e6', C.red] }
            const [l, bg, col] = stMap[it.state] || ['—', '#ececea', C.grey]
            return (
              <View key={it.key}>
                <View style={s.itemRow}>
                  <Text style={{ fontSize: 22 }}>{it.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.itemN}>{it.name} <Text style={s.muted}>×{it.qty}</Text></Text>
                    {it.state === 'substituted' && <Text style={s.subNote}>↻ {it.replacement?.name} · {inr(it.replacement?.unitPrice)}</Text>}
                  </View>
                  <View style={[s.iPill, { backgroundColor: bg }]}><Text style={[s.iPillT, { color: col }]}>{l}</Text></View>
                  <Text style={s.itemP}>{inr(it.unitPrice * it.qty)}</Text>
                </View>
                {it.state === 'oos_proposed' && (
                  <View style={s.subBox}>
                    <Text style={s.subH}>🔁 Replacement proposed: {it.replacement?.emoji} {it.replacement?.name} — {inr(it.replacement?.unitPrice)}</Text>
                    <View style={{ flexDirection: 'row', gap: 9, marginTop: 10 }}>
                      <TouchableOpacity style={s.btnSm} onPress={() => doAct('approve_sub', { key: it.key })}>
                        <Text style={s.btnSmT}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[s.btnSm, s.btnGhost]} onPress={() => doAct('refund_instead', { key: it.key })}>
                        <Text style={[s.btnSmT, { color: C.ink }]}>Refund instead</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )
          })}
        </View>

        {(o.status === 'shopping' || o.status === 'ready' || o.status === 'en_route') && (
          <View style={s.card}>
            <Text style={s.h3}>💬 Chat · {shopper?.name || 'Shopper'}</Text>
            <FlatList
              data={[...o.chat].reverse()}
              inverted
              keyExtractor={(_, i) => String(i)}
              renderItem={({ item: m }) => (
                <View style={[s.bubble, m.from === 'customer' ? s.bubbleMe : s.bubbleThem]}>
                  <Text style={s.bubbleWho}>{m.from === 'customer' ? 'You' : 'Shopper'}:</Text>
                  <Text style={s.bubbleT}>{m.text}</Text>
                </View>
              )}
              style={{ maxHeight: 190, marginBottom: 10 }}
              ListEmptyComponent={<Text style={s.muted}>Say hi — coordinate drop-off, gate codes…</Text>}
            />
            <View style={{ flexDirection: 'row', gap: 9 }}>
              <TextInput style={s.chatIn} placeholder="Type a message…" placeholderTextColor="#9b9b95"
                value={msg} onChangeText={setMsg} />
              <TouchableOpacity style={s.btnSm} onPress={() => { const t = msg.trim(); if (!t) return; setMsg(''); doAct('chat', { text: t }) }}>
                <Text style={s.btnSmT}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={s.card}>
          <Text style={s.h3}>🧾 Receipt</Text>
          {[['Items', inr(o.itemsSubtotal)], ['Delivery', o.fees.delivery ? inr(o.fees.delivery) : 'FREE'],
            ['Service', inr(o.fees.service)], ['Tax', inr(o.fees.tax)], ['Tip', inr(o.fees.tip)]].map(([l, v]) => (
            <View key={l} style={s.feeRow}><Text style={s.feeL}>{l}</Text><Text style={s.feeV}>{v}</Text></View>
          ))}
          <View style={s.totalRow}><Text style={s.totalL}>Total</Text><Text style={s.totalV}>{inr(o.total)}</Text></View>
          <Text style={s.muted}>Payment: {o.payment}</Text>
          {o.proof && <Text style={s.muted}>Proof: {o.proof.type === 'otp' ? `OTP ${o.proof.value}` : '📷 doorstep photo'}</Text>}
        </View>

        <View style={s.card}>
          <Text style={s.h3}>📅 Timeline</Text>
          {o.timeline.map((t, i) => (
            <View key={i} style={s.tlRow}>
              <View style={s.tlDot} />
              <View style={{ flex: 1 }}>
                <Text style={s.tlL}>{t.label}</Text>
                <Text style={s.muted}>{new Date(t.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</Text>
              </View>
            </View>
          ))}
        </View>

        {o.status === 'delivered' && !o.rating && (
          <View style={s.card}>
            <Text style={s.h3}>⭐ Rate your delivery</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[1, 2, 3, 4, 5].map(n => (
                <TouchableOpacity key={n} onPress={() => { setRate(n); doAct('rate', { stars: n }) }}>
                  <Text style={{ fontSize: 34, color: rate && n <= rate ? '#f5a623' : '#dcdad4' }}>★</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
        {o.rating ? <View style={s.card}><Text style={s.h3}>You rated {o.rating}★ — thanks!</Text></View> : null}

        {['placed', 'shopping'].includes(o.status) && (
          <TouchableOpacity style={[s.btnSm, { alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 14, marginTop: 4 }]}
            onPress={() => doAct('cancel')}>
            <Text style={[s.btnSmT, { textAlign: 'center' }]}>Cancel order</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', paddingHorizontal: 14, paddingTop: 54, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f1f0ec', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: C.ink, flex: 1 },
  pill: { borderRadius: 99, paddingHorizontal: 11, paddingVertical: 4 },
  pillT: { fontSize: 11.5, fontWeight: '800' },
  banner: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 13 },
  headline: { fontSize: 17.5, fontWeight: '800', color: C.ink },
  sub: { fontSize: 12, color: C.grey, marginTop: 5 },
  steps: { flexDirection: 'row', marginTop: 16 },
  stepWrap: { flex: 1, alignItems: 'center', position: 'relative' },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#e2e0da', marginBottom: 6, zIndex: 2 },
  stepT: { fontSize: 10, color: C.grey, fontWeight: '600' },
  line: { position: 'absolute', top: 5, left: '50%', width: '100%', height: 3, backgroundColor: '#e2e0da' },
  mapCard: { borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.line, marginBottom: 13, backgroundColor: '#fff' },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 15, marginBottom: 13 },
  h3: { fontSize: 14.5, fontWeight: '800', color: C.ink, marginBottom: 11 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#f1f0ec' },
  itemN: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  itemP: { fontSize: 13, fontWeight: '800', color: C.ink, minWidth: 50, textAlign: 'right' },
  subNote: { fontSize: 11.5, color: '#c25708', fontWeight: '700', marginTop: 2 },
  muted: { color: C.grey, fontSize: 11.5 },
  iPill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  iPillT: { fontSize: 10.5, fontWeight: '800' },
  subBox: { backgroundColor: '#fff8ec', borderWidth: 1, borderColor: '#f5d9a8', borderRadius: 12, padding: 13, marginBottom: 10 },
  subH: { fontSize: 13, color: '#a35d00', fontWeight: '700' },
  btnSm: { backgroundColor: C.green, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 9 },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1.4, borderColor: C.line },
  btnSmT: { color: '#fff', fontWeight: '800', fontSize: 13 },
  bubble: { maxWidth: '86%', borderRadius: 14, padding: 10, marginVertical: 4 },
  bubbleMe: { backgroundColor: '#e3f2e3', alignSelf: 'flex-end' },
  bubbleThem: { backgroundColor: '#f1f0ec', alignSelf: 'flex-start' },
  bubbleWho: { fontSize: 10.5, color: C.grey, fontWeight: '800', marginBottom: 2 },
  bubbleT: { fontSize: 13.5, color: C.ink },
  chatIn: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 99, paddingHorizontal: 15, paddingVertical: 10, fontSize: 14 },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  feeL: { fontSize: 13.5, color: '#444' }, feeV: { fontSize: 13.5, color: '#444' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1.5, borderTopColor: C.line, marginTop: 7, paddingTop: 11 },
  totalL: { fontWeight: '800', fontSize: 15.5, color: C.ink }, totalV: { fontWeight: '900', fontSize: 16.5, color: C.ink },
  tlRow: { flexDirection: 'row', gap: 11, paddingVertical: 6 },
  tlDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.green, marginTop: 5 },
  tlL: { fontSize: 13.5, color: C.ink }
})

const m = StyleSheet.create({
  wrap: { height: 210, backgroundColor: '#f3f1ec' },
  pin: { position: 'absolute', alignItems: 'center', transform: [{ translateX: -22 }] },
  pinC: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff' },
  pinT: { fontSize: 10, fontWeight: '800', color: C.ink, marginTop: 3, backgroundColor: 'rgba(255,255,255,.85)', paddingHorizontal: 5, borderRadius: 6, overflow: 'hidden' },
  rider: { position: 'absolute', width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 2.5, borderColor: C.green, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: -18 }, { translateY: -18 }] },
  chip: { position: 'absolute', left: 12, bottom: 12, backgroundColor: '#fff', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7 },
  chipT: { fontSize: 12.5, fontWeight: '800', color: C.ink }
})
