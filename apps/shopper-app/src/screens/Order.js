import React, { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, TextInput, FlatList, StyleSheet, Image } from 'react-native'
import { productImg } from '../ui'
import { C, inr, act, STATUS } from '../api'
import { useLang } from '../i18n'

const km = id => ((id.charCodeAt(id.length - 1) * 7) % 5) + 1.4
const estPay = o => Math.round(o.itemsSubtotal * 0.12 + 35 + km(o.id) * 6)

export default function Order({ data, nav, back, route }) {
  const { t } = useLang()
  const raw = data.orders.find(o => o.id === route.orderId)
  const [oosKey, setOosKey] = useState(null)
  const [msg, setMsg] = useState('')
  const [otp, setOtp] = useState('')
  if (!raw) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>Order not found</Text></View>
  const store = data.stores.find(x => x.id === raw.storeId)
  const o = raw
  const resolved = o.items.filter(i => ['picked', 'substituted', 'refunded'].includes(i.state)).length
  const pending = o.items.length - resolved

  const doAct = (type, payload = {}) =>
    act(o.id, 'shopper', type, payload).then(() => setOosKey(null)).catch(e => alert(e.message))

  const suggestions = it => {
    const orig = data.products.find(p => p.id === it.productId)
    return data.products
      .filter(p => p.storeId === o.storeId && p.stock && p.id !== it.productId && (!orig || p.category === orig.category))
      .sort((a, b) => Math.abs(a.price - it.unitPrice) - Math.abs(b.price - it.unitPrice))
      .slice(0, 4)
  }

  const cta = () => {
    if (o.status === 'shopping') return (
      <TouchableOpacity style={[s.cta, pending > 0 && { opacity: 0.45 }]} disabled={pending > 0} onPress={() => doAct('checkout')}>
        <Text style={s.ctaT}>Head to checkout ({resolved}/{o.items.length})</Text>
      </TouchableOpacity>
    )
    if (o.status === 'ready') return (
      <TouchableOpacity style={s.cta} onPress={() => doAct('start_delivery')}>
        <Text style={s.ctaT}>Start delivery →</Text>
      </TouchableOpacity>
    )
    if (o.status === 'en_route') return (
      <View style={s.proof}>
        <Text style={s.h3}>📷 Proof of delivery</Text>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: 11 }}>
          <TouchableOpacity style={[s.chipBtn, s.chipOn]} onPress={() => {}}>
            <Text style={[s.chipT, { color: C.green }]}>📷 Photo at door</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.chipBtn} onPress={() => setOtp('____')}>
            <Text style={s.chipT}>🔑 OTP handoff</Text>
          </TouchableOpacity>
        </View>
        {otp === '____' ? (
          <View style={{ flexDirection: 'row', gap: 9 }}>
            <TextInput style={s.otpIn} placeholder="4-digit OTP" placeholderTextColor="#9b9b95"
              keyboardType="number-pad" maxLength={4} value={otp === '____' ? '' : otp}
              onChangeText={t => setOtp(t.length === 4 ? t : '____')} />
            <TouchableOpacity style={[s.cta, { flex: 1 }]} disabled={otp.length !== 4 || otp === '____'}
              onPress={() => doAct('deliver', { proofType: 'otp', proofValue: otp })}>
              <Text style={s.ctaT}>Confirm</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={s.cta} onPress={() => doAct('deliver', { proofType: 'photo', proofValue: `doorstep-${o.id}.jpg` })}>
            <Text style={s.ctaT}>📸 Capture photo & deliver</Text>
          </TouchableOpacity>
        )}
      </View>
    )
    return (
      <View style={s.doneBox}>
        <Text style={{ fontSize: 40, textAlign: 'center' }}>🎉</Text>
        <Text style={s.doneT}>Delivered — ₹{estPay(o)} + {inr(o.fees.tip)} earned</Text>
        <Text style={s.muted}>Proof: {o.proof?.type === 'otp' ? `OTP ${o.proof.value}` : '📷 doorstep photo'}</Text>
        <TouchableOpacity style={s.cta} onPress={() => nav('home')}><Text style={s.ctaT}>← Back to batches</Text></TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={s.top}>
        <TouchableOpacity onPress={back} style={s.back}><Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>‹</Text></TouchableOpacity>
        <Text style={s.title}>{o.id} · {store?.name}</Text>
        <View style={[s.pill, { backgroundColor: STATUS[o.status][1] }]}>
          <Text style={[s.pillT, { color: STATUS[o.status][2] }]}>{t(STATUS[o.status][0])}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
        <View style={s.banner}>
          <Text style={s.head}>
            {o.status === 'shopping' ? `🛍 Shopping for ${o.customerName}`
              : o.status === 'ready' ? '📦 Packed — checkout & deliver'
              : o.status === 'en_route' ? '🛵 Navigating to customer' : '✅ Done'}
          </Text>
          <Text style={s.sub}>📍 {store?.address} → {o.address.line}</Text>
          <View style={s.prog}><View style={[s.progI, { width: `${(resolved / o.items.length) * 100}%` }]} /></View>
          <Text style={s.sub}>{resolved}/{o.items.length} resolved{pending > 0 ? ` · ${pending} pending` : ''} · pay ₹{estPay(o)} + {inr(o.fees.tip)} tip</Text>
          {cta()}
        </View>

        {(o.status === 'shopping' || o.status === 'ready') && (
          <View style={s.card}>
            <Text style={s.h3}>🛒 Pick list — aisle order</Text>
            {o.items.map(it => {
              const done = ['picked', 'substituted', 'refunded'].includes(it.state)
              return (
                <View key={it.key}>
                  <View style={[s.row, done && { opacity: 0.65 }]}>
                    <Image source={productImg(data.products.find(p => p.id === it.productId) || it)} style={s.productThumb} />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.rowN, done && { textDecorationLine: 'line-through', color: C.grey }]}>{it.name}</Text>
                      {it.state === 'oos_proposed' && <Text style={s.wait}>⏳ waiting for customer…</Text>}
                      {it.state === 'substituted' && <Text style={s.swap}>↻ {it.replacement?.name}</Text>}
                      {it.state === 'refunded' && <Text style={s.swap}>↩ refunded</Text>}
                      {it.state === 'picked' && <Text style={s.ok}>✓ picked · {inr(it.unitPrice * it.qty)}</Text>}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      {it.state === 'pending' && <>
                        <TouchableOpacity style={s.okBtn} onPress={() => doAct('picked', { key: it.key })}>
                          <Text style={s.okBtnT}>✓</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={s.oosBtn} onPress={() => setOosKey(oosKey === it.key ? null : it.key)}>
                          <Text style={s.oosBtnT}>OOS</Text>
                        </TouchableOpacity>
                      </>}
                      {it.state === 'oos_proposed' && (
                        <TouchableOpacity style={s.okBtn} onPress={() => doAct('picked', { key: it.key })}>
                          <Text style={s.okBtnT}>Found it</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                  {oosKey === it.key && (
                    <View style={s.oosPanel}>
                      <Text style={s.oosH}>Suggest a replacement for {it.name}:</Text>
                      {suggestions(it).map(r => (
                        <TouchableOpacity key={r.id} style={s.oosOpt}
                          onPress={() => doAct('propose_oos', { key: it.key, replacementId: r.id })}>
                          <View style={{flexDirection:'row',alignItems:'center',gap:10}}><Image source={productImg(r)} style={s.suggestThumb}/><Text style={s.oosOptT}>{r.name} — {inr(r.price)} <Text style={s.muted}>{r.unit}</Text></Text></View>
                        </TouchableOpacity>
                      ))}
                      {!suggestions(it).length && <Text style={s.muted}>No same-category stock — ask customer for a refund in chat.</Text>}
                      <TouchableOpacity onPress={() => setOosKey(null)}><Text style={s.muted}>Cancel</Text></TouchableOpacity>
                    </View>
                  )}
                </View>
              )
            })}
          </View>
        )}

        <View style={s.card}>
          <Text style={s.h3}>💬 Chat · {o.customerName}</Text>
          <FlatList
            data={[...o.chat].reverse()}
            inverted
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item: m }) => (
              <View style={[s.bubble, m.from === 'shopper' ? s.bubbleMe : s.bubbleThem]}>
                <Text style={s.bubbleWho}>{m.from === 'shopper' ? 'You' : 'Customer'}:</Text>
                <Text style={s.bubbleT}>{m.text}</Text>
              </View>
            )}
            style={{ maxHeight: 180, marginBottom: 10 }}
            ListEmptyComponent={<Text style={s.muted}>Message the customer about substitutions or drop-off.</Text>}
          />
          <View style={{ flexDirection: 'row', gap: 9 }}>
            <TextInput style={s.chatIn} placeholder="Type a message…" placeholderTextColor="#9b9b95"
              value={msg} onChangeText={setMsg} />
            <TouchableOpacity style={s.okBtn} onPress={() => { const t = msg.trim(); if (!t) return; setMsg(''); doAct('chat', { text: t }) }}>
              <Text style={s.okBtnT}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.h3}>📅 Timeline</Text>
          {o.timeline.map((t, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10, paddingVertical: 5 }}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.green, marginTop: 5 }} />
              <View style={{ flex: 1 }}>
                <Text style={s.tlL}>{t.label}</Text>
                <Text style={s.muted}>{new Date(t.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', paddingHorizontal: 14, paddingTop: 54, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f1f0ec', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: C.ink, flex: 1 },
  pill: { borderRadius: 99, paddingHorizontal: 11, paddingVertical: 4 },
  pillT: { fontSize: 11.5, fontWeight: '800' },
  banner: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 13, marginTop: 4 },
  head: { fontSize: 17, fontWeight: '800', color: C.ink },
  sub: { fontSize: 12, color: C.grey, marginTop: 6 },
  prog: { height: 9, backgroundColor: '#ececea', borderRadius: 99, marginTop: 11, overflow: 'hidden' },
  progI: { height: 9, backgroundColor: C.green, borderRadius: 99 },
  cta: { backgroundColor: C.green, borderRadius: 99, paddingVertical: 14, alignItems: 'center', marginTop: 13 },
  ctaT: { color: '#fff', fontWeight: '800', fontSize: 14.5 },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 15, marginBottom: 13 },
  h3: { fontSize: 14.5, fontWeight: '800', color: C.ink, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f0ec' },
  productThumb: { width: 48, height: 48, borderRadius: 11, backgroundColor: '#f3f6f3' },
  suggestThumb: { width: 38, height: 38, borderRadius: 9, backgroundColor: '#f3f6f3' },
  rowN: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  wait: { fontSize: 11, color: C.amber, fontWeight: '700', marginTop: 2 },
  swap: { fontSize: 11.5, color: '#c25708', fontWeight: '700', marginTop: 2 },
  ok: { fontSize: 11.5, color: C.green, fontWeight: '700', marginTop: 2 },
  okBtn: { backgroundColor: C.green, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  okBtnT: { color: '#fff', fontWeight: '800', fontSize: 12.5 },
  oosBtn: { borderWidth: 1.5, borderColor: C.orange, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#fff' },
  oosBtnT: { color: C.orange, fontWeight: '800', fontSize: 12.5 },
  oosPanel: { backgroundColor: '#fff8ec', borderWidth: 1, borderColor: '#f5d9a8', borderRadius: 12, padding: 13, marginBottom: 11, gap: 8 },
  oosH: { fontSize: 13, fontWeight: '800', color: '#a35d00' },
  oosOpt: { backgroundColor: '#fff', borderWidth: 1.4, borderColor: C.line, borderRadius: 10, padding: 11 },
  oosOptT: { fontSize: 13, color: C.ink, fontWeight: '600' },
  muted: { color: C.grey, fontSize: 11.5 },
  proof: { marginTop: 13, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 13 },
  chipBtn: { borderWidth: 1.5, borderColor: C.line, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#fff' },
  chipOn: { borderColor: C.green, backgroundColor: '#f0f9f0' },
  chipT: { fontSize: 12.5, fontWeight: '700', color: C.grey },
  otpIn: { flex: 1.4, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16, letterSpacing: 4 },
  doneBox: { alignItems: 'center', marginTop: 14 },
  doneT: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 8 },
  bubble: { maxWidth: '86%', borderRadius: 14, padding: 10, marginVertical: 4 },
  bubbleMe: { backgroundColor: '#e3f2e3', alignSelf: 'flex-end' },
  bubbleThem: { backgroundColor: '#f1f0ec', alignSelf: 'flex-start' },
  bubbleWho: { fontSize: 10.5, color: C.grey, fontWeight: '800', marginBottom: 2 },
  bubbleT: { fontSize: 13.5, color: C.ink },
  chatIn: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 99, paddingHorizontal: 15, paddingVertical: 10, fontSize: 14 },
  tlL: { fontSize: 13.5, color: C.ink }
})
