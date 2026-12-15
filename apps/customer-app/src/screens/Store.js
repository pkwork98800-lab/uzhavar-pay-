import React, { useState } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity, Image, StyleSheet } from 'react-native'
import { C, inr } from '../api'
import { getCart, setQty, subscribe, cartCount } from '../cart'
import { AppHeader, TabBar, catImg, productImg } from '../ui'
import { useLang } from '../i18n'

export default function Store({ data, nav, back, route }) {
  const { t } = useLang()
  const store = data.stores.find(s => s.id === route.storeId)
  const products = data.products.filter(p => p.storeId === route.storeId)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [sort, setSort] = useState('popular')
  const [, f] = useState(0)
  React.useEffect(() => subscribe(() => f(x => x + 1)), [])

  const cart = getCart(store.id)
  const cats = ['All', ...new Set(products.map(p => p.category))]
  let shown = products.filter(p =>
    (cat === 'All' || p.category === cat) &&
    (!q || p.name.toLowerCase().includes(q.toLowerCase())))
  if (sort === 'low') shown = [...shown].sort((a, b) => a.price - b.price)
  if (sort === 'high') shown = [...shown].sort((a, b) => b.price - a.price)
  if (sort === 'name') shown = [...shown].sort((a, b) => a.name.localeCompare(b.name))
  const count = cartCount(cart)
  const sub = Object.entries(cart).reduce((a, [pid, qty]) => {
    const p = products.find(x => x.id === pid); return a + (p ? p.price * qty : 0)
  }, 0)

  const onTab = k => {
    if (k === 'home') return nav('home')
    if (k === 'catalog') return
    if (k === 'orders') return nav('orders')
    if (k === 'cart') return count > 0 ? nav('checkout', { storeId: store.id }) : nav('home')
    if (k === 'profile') return nav('orders')
  }

  return (
    <View style={{ flex: 1 }}>
      <AppHeader cartCount={count} onCart={() => count > 0 && nav('checkout', { storeId: store.id })} />
      <View style={s.searchWrap}>
        <TextInput style={s.search} placeholder={t('searchPlaceholder')} placeholderTextColor="#9aa398"
          value={q} onChangeText={setQ} />
      </View>
      <Text style={s.title}>{t('freshCatalog')} · {store.name}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {cats.map(c => (
          <TouchableOpacity key={c} onPress={() => setCat(c)} style={[s.chip, cat === c && s.chipOn]}>
            <Text style={[s.chipT, cat === c && s.chipTOn]}>{t(c)}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={s.chip} onPress={() => setSort(sort === 'popular' ? 'low' : sort === 'low' ? 'high' : sort === 'high' ? 'name' : 'popular')}>
          <Text style={s.chipT}>{t('sortBy')}: {t(sort === 'popular' ? 'popular' : sort === 'low' ? 'priceLow' : sort === 'high' ? 'priceHigh' : 'nameAZ')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <ScrollView contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 14 }}>
        <View style={s.grid}>
          {shown.map(p => {
            const qty = cart[p.id] || 0
            return (
              <View key={p.id} style={[s.card, !p.stock && { opacity: 0.5 }]}>
                <Image source={productImg(p)} style={s.pImg} accessibilityLabel={p.name} />
                <Text style={s.pName} numberOfLines={2}>{p.name}</Text>
                <Text style={s.pUnit}>{p.unit}</Text>
                <View style={s.pFoot}>
                  <Text style={s.pPrice}>{inr(p.price)}</Text>
                  {!p.stock ? <Text style={s.oos}>{t('outOfStock')}</Text>
                    : qty === 0
                      ? <TouchableOpacity style={s.add} onPress={() => setQty(store.id, p.id, 1)}><Text style={s.addT}>{t('add')}</Text></TouchableOpacity>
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
        {!shown.length && <Text style={s.empty}>{t('noProducts')}</Text>}
      </ScrollView>

      {count > 0 && (
        <TouchableOpacity style={s.cartBar} onPress={() => nav('checkout', { storeId: store.id })}>
          <Text style={s.cartN}>{count}</Text>
          <Text style={s.cartT}>{t('items')}</Text>
          <Text style={s.cartT}>{t('total')} {inr(sub)}</Text>
        </TouchableOpacity>
      )}
      <TabBar active="catalog" onTab={onTab} cartCount={count} />
    </View>
  )
}

const s = StyleSheet.create({
  searchWrap: { paddingHorizontal: 14, paddingTop: 12 },
  search: { backgroundColor: '#f3f6f3', borderWidth: 1.4, borderColor: C.line, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 11, fontSize: 14.5 },
  title: { fontSize: 20, fontWeight: '800', color: C.ink, paddingHorizontal: 16, marginTop: 14 },
  chips: { paddingHorizontal: 14, paddingTop: 12, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: '#fff', borderWidth: 1.4, borderColor: C.line },
  chipOn: { backgroundColor: C.green, borderColor: C.green },
  chipT: { fontSize: 12.5, color: C.ink2, fontWeight: '700' },
  chipTOn: { color: '#fff', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 11, marginTop: 8 },
  card: { width: '48%', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 10 },
  pImg: { width: '100%', height: 96, borderRadius: 10 },
  pName: { fontSize: 13.5, fontWeight: '700', color: C.green, marginTop: 8 },
  pUnit: { fontSize: 11.5, color: C.grey, marginTop: 2 },
  pFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  pPrice: { fontSize: 15.5, fontWeight: '800', color: C.ink },
  oos: { fontSize: 10.5, fontStyle: 'italic', color: C.grey },
  add: { backgroundColor: C.green, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 7 },
  addT: { color: '#fff', fontWeight: '800', fontSize: 13 },
  step: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.green, borderRadius: 99, overflow: 'hidden' },
  stepB: { paddingHorizontal: 10, paddingVertical: 6 },
  stepT: { color: '#fff', fontWeight: '800', fontSize: 16 },
  stepQ: { color: '#fff', fontWeight: '800', fontSize: 13.5, minWidth: 16, textAlign: 'center' },
  empty: { textAlign: 'center', color: C.grey, padding: 30 },
  cartBar: { position: 'absolute', bottom: 86, left: 16, right: 16, backgroundColor: C.greenDk, borderRadius: 99, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 15, elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  cartN: { backgroundColor: '#fff', color: C.greenDk, fontWeight: '800', borderRadius: 99, paddingHorizontal: 8, fontSize: 13, overflow: 'hidden' },
  cartT: { color: '#fff', fontWeight: '800', fontSize: 15 }
})
