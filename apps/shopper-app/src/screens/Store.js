import React, { useState } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { C, inr } from '../api'
import { getCart, setQty, subscribe, cartCount } from '../cart'

export default function Store({ data, nav, back, route }) {
  const store = data.stores.find(s => s.id === route.storeId)
  const products = data.products.filter(p => p.storeId === route.storeId)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [, f] = useState(0)
  React.useEffect(() => subscribe(() => f(x => x + 1)), [])

  const cart = getCart(store.id)
  const cats = ['All', ...new Set(products.map(p => p.category))]
  const shown = products.filter(p =>
    (cat === 'All' || p.category === cat) &&
    (!q || p.name.toLowerCase().includes(q.toLowerCase())))
  const count = cartCount(cart)
  const sub = Object.entries(cart).reduce((a, [pid, qty]) => {
    const p = products.find(x => x.id === pid); return a + (p ? p.price * qty : 0)
  }, 0)

  return (
    <View style={{ flex: 1 }}>
      <View style={s.top}>
        <TouchableOpacity onPress={back} style={s.back}><Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>‹</Text></TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{store.emoji} {store.name}</Text>
          <Text style={s.meta}>⭐ {store.rating} · {store.address} · {store.hours}</Text>
        </View>
      </View>
      <View style={s.searchWrap}>
        <TextInput style={s.search} placeholder="Search products…" placeholderTextColor="#9b9b95"
          value={q} onChangeText={setQ} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catRow} contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}>
        {cats.map(c => (
          <TouchableOpacity key={c} onPress={() => setCat(c)} style={[s.cat, cat === c && s.catOn]}>
            <Text style={[s.catT, cat === c && s.catTOn]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 14 }}>
        <View style={s.grid}>
          {shown.map(p => {
            const qty = cart[p.id] || 0
            return (
              <View key={p.id} style={[s.card, !p.stock && { opacity: 0.5 }]}>
                <Text style={{ fontSize: 40, textAlign: 'center', backgroundColor: '#fafaf8', borderRadius: 10, paddingVertical: 12 }}>{p.emoji}</Text>
                <Text style={s.pName} numberOfLines={2}>{p.name}</Text>
                <Text style={s.pUnit}>{p.unit}</Text>
                <View style={s.pFoot}>
                  <Text style={s.pPrice}>{inr(p.price)}</Text>
                  {!p.stock ? <Text style={s.oos}>Out of stock</Text>
                    : qty === 0
                      ? <TouchableOpacity style={s.add} onPress={() => setQty(store.id, p.id, 1)}>
                          <Text style={s.addT}>Add</Text>
                        </TouchableOpacity>
                      : <View style={s.step}>
                          <TouchableOpacity style={s.stepB} onPress={() => setQty(store.id, p.id, qty - 1)}><Text style={s.stepT}>−</Text></TouchableOpacity>
                          <Text style={s.stepQ}>{qty}</Text>
                          <TouchableOpacity style={s.stepB} onPress={() => setQty(store.id, p.id, qty + 1)}><Text style={s.stepT}>+</Text></TouchableOpacity>
                        </View>}
                </View>
              </View>
            )
          })}
        </View>
        {!shown.length && <Text style={s.empty}>No products found</Text>}
      </ScrollView>

      {count > 0 && (
        <TouchableOpacity style={s.cartBar} onPress={() => nav('checkout', { storeId: store.id })}>
          <Text style={s.cartN}>{count}</Text>
          <Text style={s.cartT}>View cart · {inr(sub)} →</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', paddingHorizontal: 14, paddingTop: 54, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f1f0ec', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: C.ink },
  meta: { fontSize: 11.5, color: C.grey, marginTop: 2 },
  searchWrap: { backgroundColor: '#fff', paddingHorizontal: 14, paddingBottom: 12 },
  search: { backgroundColor: '#f1f0ec', borderRadius: 99, paddingHorizontal: 16, paddingVertical: 11, fontSize: 14.5 },
  catRow: { maxHeight: 46, marginTop: 10, marginBottom: 6 },
  cat: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  catOn: { backgroundColor: '#e3f2e3', borderColor: C.green },
  catT: { fontSize: 13, color: C.grey, fontWeight: '600' },
  catTOn: { color: C.green, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 11 },
  card: { width: '48%', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12 },
  pName: { fontSize: 13.5, fontWeight: '700', color: C.ink, marginTop: 8 },
  pUnit: { fontSize: 11.5, color: C.grey, marginTop: 2 },
  pFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  pPrice: { fontSize: 15.5, fontWeight: '800', color: C.ink },
  oos: { fontSize: 10.5, fontStyle: 'italic', color: C.grey },
  add: { borderWidth: 1.6, borderColor: C.green, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#fff' },
  addT: { color: C.green, fontWeight: '800', fontSize: 13 },
  step: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.green, borderRadius: 99, overflow: 'hidden' },
  stepB: { paddingHorizontal: 10, paddingVertical: 6 },
  stepT: { color: '#fff', fontWeight: '800', fontSize: 16 },
  stepQ: { color: '#fff', fontWeight: '800', fontSize: 13.5, minWidth: 16, textAlign: 'center' },
  empty: { textAlign: 'center', color: C.grey, padding: 30 },
  cartBar: { position: 'absolute', bottom: 20, left: 16, right: 16, backgroundColor: C.green, borderRadius: 99, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 16, elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  cartN: { backgroundColor: '#fff', color: C.green, fontWeight: '800', borderRadius: 99, paddingHorizontal: 8, fontSize: 13, overflow: 'hidden' },
  cartT: { color: '#fff', fontWeight: '800', fontSize: 15.5 }
})
