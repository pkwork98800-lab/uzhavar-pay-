import React, { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, Alert, Image, StyleSheet } from 'react-native'
import { C, inr, api, genSlots } from '../api'
import { getCart, setQty, clearCart, subscribe } from '../cart'
import { AppHeader, catImg, productImg } from '../ui'
import { useLang } from '../i18n'

export default function Checkout({ data, nav, back, route }) {
  const { t } = useLang()
  const store = data.stores.find(s => s.id === route.storeId)
  const [, f] = useState(0)
  React.useEffect(() => subscribe(() => f(x => x + 1)), [])
  const cart = getCart(store.id)
  const lines = Object.entries(cart).map(([pid, qty]) => ({ p: data.products.find(x => x.id === pid), qty })).filter(l => l.p)

  const [slot, setSlot] = useState(null)
  const [pay, setPay] = useState('upi')
  const [tip, setTip] = useState(20)
  const [subDef, setSubDef] = useState('best')
  const [subs, setSubs] = useState({})
  const [busy, setBusy] = useState(false)
  const slots = React.useMemo(genSlots, [])

  const sub = lines.reduce((a, l) => a + l.p.price * l.qty, 0)
  const delivery = (sub >= 699 ? 0 : store.deliveryFee) + (slot?.peak ? 20 : 0)
  const service = Math.round(sub * 0.05 * 100) / 100
  const tax = Math.round(sub * 0.08 * 100) / 100
  const total = sub + delivery + service + tax + tip
  const underMin = sub < store.minBasket

  const SUB_OPTS = [['best', t('bestMatch')], ['ask', t('askMe')], ['none', t('refundInstead')]]

  const place = async () => {
    setBusy(true)
    try {
      const o = await api('/api/orders', {
        method: 'POST',
        body: {
          storeId: store.id,
          items: lines.map(l => ({ productId: l.p.id, qty: l.qty, subPref: subs[l.p.id] || subDef })),
          slot,
          payment: pay === 'cod' ? 'Cash on delivery' : pay === 'card' ? 'Card · •••• 4242' : 'UPI · ok@upi',
          tip,
          address: { line: '221B Flat 402, HSR Layout, Bengaluru 560102', x: 82, y: 22 }
        }
      })
      clearCart(store.id)
      nav('tracking', { orderId: o.id }, true)
    } catch (e) { Alert.alert(t('couldNotPlace'), e.message) }
    setBusy(false)
  }

  const fee = (l, v) => <View style={s.feeRow}><Text style={s.feeL}>{l}</Text><Text style={s.feeV}>{v}</Text></View>

  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={s.pageTitle}>{t('cart')} · {store.name}</Text>
        <View style={s.card}>
          <Text style={s.h3}>{t('yourItems')} ({lines.length})</Text>
          {lines.map(({ p, qty }) => (
            <View key={p.id} style={s.item}>
              <Image source={productImg(p)} style={s.itemImg} accessibilityLabel={p.name} />
              <View style={{ flex: 1 }}>
                <Text style={s.itemN}>{p.name} <Text style={s.muted}>({p.unit})</Text></Text>
                <View style={s.subRow}>
                  <Text style={s.muted}>{t('ifOos')}</Text>
                  {SUB_OPTS.map(([v, l]) => (
                    <TouchableOpacity key={v} style={[s.subOpt, (subs[p.id] || subDef) === v && s.subOptOn]}
                      onPress={() => setSubs({ ...subs, [p.id]: v })}>
                      <Text style={[s.subOptT, (subs[p.id] || subDef) === v && s.subOptTOn]}>{l}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={s.step}>
                <TouchableOpacity style={s.stepB} onPress={() => setQty(store.id, p.id, qty - 1)}><Text style={s.stepT}>−</Text></TouchableOpacity>
                <Text style={s.stepQ}>{qty}</Text>
                <TouchableOpacity style={s.stepB} onPress={() => setQty(store.id, p.id, qty + 1)}><Text style={s.stepT}>+</Text></TouchableOpacity>
              </View>
              <Text style={s.itemP}>{inr(p.price * qty)}</Text>
            </View>
          ))}
          {!lines.length && <Text style={s.muted}>{t('emptyCart')}</Text>}
        </View>

        <View style={s.card}>
          <Text style={s.h3}>{t('deliverySlot')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
            {slots.map((sl, i) => (
              <TouchableOpacity key={i} style={[s.slot, slot === sl && s.slotOn]} onPress={() => setSlot(sl)}>
                <Text style={s.slotD}>{sl.date === 'Today' ? t('today') : sl.date}</Text>
                <Text style={s.slotL}>{sl.label}</Text>
                <Text style={s.slotP}>{sl.peak ? `${t('peak')} +₹20` : t('standard')}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={s.card}>
          <Text style={s.h3}>{t('oosTitle')}</Text>
          {[['best', t('bestMatch'), t('subBest')], ['ask', t('askMe'), t('subAsk')], ['none', t('refundInstead'), t('subNone')]].map(([v, tt, d]) => (
            <TouchableOpacity key={v} style={[s.pay, subDef === v && s.payOn]} onPress={() => setSubDef(v)}>
              <Text style={[s.payT, subDef === v && { color: C.green, fontWeight: '800' }]}>{tt}</Text>
              <Text style={s.muted}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.card}>
          <Text style={s.h3}>{t('payment')}</Text>
          {[['upi', 'UPI — GPay / PhonePe / Paytm'], ['card', 'Card •••• 4242 (Visa)'], ['cod', 'Cash on delivery']].map(([v, l]) => (
            <TouchableOpacity key={v} style={[s.pay, pay === v && s.payOn]} onPress={() => setPay(v)}>
              <Text style={[s.payT, pay === v && { color: C.green, fontWeight: '800' }]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.card}>
          <Text style={s.h3}>{t('tipShopper')}</Text>
          <View style={{ flexDirection: 'row', gap: 9, flexWrap: 'wrap' }}>
            {[0, 20, 40, 60].map(tt => (
              <TouchableOpacity key={tt} style={[s.tip, tip === tt && s.tipOn]} onPress={() => setTip(tt)}>
                <Text style={[s.tipT, tip === tt && { color: C.green }]}>{tt === 0 ? t('noTip') : inr(tt)}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[s.muted, { marginTop: 8 }]}>{t('goesToShopper')}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.h3}>{t('orderSummary')}</Text>
          {fee(t('itemsSubtotal'), inr(sub))}
          {fee(t('deliveryFee') + (slot?.peak ? ` (${t('peak')})` : ''), delivery ? inr(delivery) : t('free'))}
          {fee(t('serviceFee'), inr(service))}
          {fee(t('tax'), inr(tax))}
          {fee(t('shopperTip'), inr(tip))}
          <View style={s.totalRow}><Text style={s.totalL}>{t('total')}</Text><Text style={s.totalV}>{inr(total)}</Text></View>
          {underMin && <Text style={s.warn}>{t('minBasket')} {inr(store.minBasket)} — {t('addMore')} {inr(store.minBasket - sub)}.</Text>}
          <TouchableOpacity style={[s.cta, (!lines.length || !slot || underMin || busy) && { opacity: 0.45 }]}
            disabled={!lines.length || !slot || underMin || busy} onPress={place}>
            <Text style={s.ctaT}>{busy ? t('placing') : `${t('placeOrder')} · ${inr(total)}`}</Text>
          </TouchableOpacity>
          {!slot && <Text style={[s.muted, { textAlign: 'center', marginTop: 8 }]}>{t('pickSlot')}</Text>}
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  pageTitle: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 14 },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 15, marginBottom: 14 },
  h3: { fontSize: 14.5, fontWeight: '800', color: C.ink, marginBottom: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#f1f0ec' },
  itemImg: { width: 40, height: 40, borderRadius: 10 },
  itemN: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  itemP: { fontSize: 13.5, fontWeight: '800', color: C.ink, minWidth: 52, textAlign: 'right' },
  muted: { color: C.grey, fontSize: 11.5, fontWeight: '400' },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5, flexWrap: 'wrap' },
  subOpt: { borderWidth: 1.2, borderColor: C.line, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: '#fff' },
  subOptOn: { borderColor: C.green, backgroundColor: '#f0f9f0' },
  subOptT: { fontSize: 10.5, color: C.grey, fontWeight: '600' },
  subOptTOn: { color: C.green, fontWeight: '800' },
  step: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f0ec', borderRadius: 99, overflow: 'hidden' },
  stepB: { paddingHorizontal: 9, paddingVertical: 5 },
  stepT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  stepQ: { color: C.ink, fontWeight: '800', fontSize: 13, minWidth: 15, textAlign: 'center' },
  slot: { width: 148, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, padding: 12 },
  slotOn: { borderColor: C.green, backgroundColor: '#f0f9f0' },
  slotD: { fontSize: 11, color: C.grey },
  slotL: { fontSize: 13.5, fontWeight: '800', color: C.ink, marginVertical: 3 },
  slotP: { fontSize: 11, color: C.orange, fontWeight: '700' },
  pay: { borderWidth: 1.5, borderColor: C.line, borderRadius: 12, padding: 13, marginBottom: 9 },
  payOn: { borderColor: C.green, backgroundColor: '#f0f9f0' },
  payT: { fontSize: 14, color: C.ink },
  tip: { borderWidth: 1.5, borderColor: C.line, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: '#fff' },
  tipOn: { borderColor: C.green, backgroundColor: '#f0f9f0' },
  tipT: { fontSize: 13.5, fontWeight: '700', color: C.grey },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  feeL: { fontSize: 13.5, color: '#444' }, feeV: { fontSize: 13.5, color: '#444' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1.5, borderTopColor: C.line, marginTop: 8, paddingTop: 12 },
  totalL: { fontSize: 16, fontWeight: '800', color: C.ink }, totalV: { fontSize: 17, fontWeight: '900', color: C.ink },
  warn: { color: C.red, fontSize: 12, marginTop: 8 },
  cta: { backgroundColor: C.green, borderRadius: 99, paddingVertical: 15, alignItems: 'center', marginTop: 14 },
  ctaT: { color: '#fff', fontWeight: '800', fontSize: 15.5 }
})
