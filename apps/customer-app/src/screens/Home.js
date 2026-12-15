import React, { useState } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity, Image, StyleSheet } from 'react-native'
import { C, inr } from '../api'
import { getCart, cartCount, subscribe, setQty } from '../cart'
import { AppHeader, TabBar, catImg, productImg, STORE_COVER, HERO_IMG } from '../ui'
import { useLang } from '../i18n'

const CATS = ['Fruits & Vegetables']

function useCart(storeId) {
  const [, f] = useState(0)
  React.useEffect(() => subscribe(() => f(x => x + 1)), [])
  return getCart(storeId)
}

export default function Home({ data, nav }) {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const stores = data.stores.filter(s =>
    s.name.toLowerCase().includes(q.toLowerCase()) || s.tagline.toLowerCase().includes(q.toLowerCase()))
  const totalItems = data.stores.reduce((a, s) => a + cartCount(getCart(s.id)), 0)
  const firstCartStore = data.stores.find(x => cartCount(getCart(x.id)) > 0)
  const homeStore = data.stores[0]
  const againIds = [...new Set(data.orders.filter(o => o.status === 'delivered')
    .flatMap(o => o.items.map(i => i.productId)))]
  const again = againIds.map(id => data.products.find(p => p.id === id)).filter(Boolean).slice(0, 8)
  const popular = data.products.filter(p => p.stock).slice(0, 8)
  const deals = data.products.filter(p => p.stock).slice(0, 10)

  const onTab = k => {
    if (k === 'home') return
    if (k === 'catalog') return nav('store', { storeId: homeStore.id })
    if (k === 'orders') return nav('orders')
    if (k === 'cart') return firstCartStore ? nav('checkout', { storeId: firstCartStore.id }) : nav('store', { storeId: homeStore.id })
    if (k === 'profile') return nav('orders')
  }

  const ProdRow = ({ p }) => {
    const cart = useCart(p.storeId)
    const qty = cart[p.id] || 0
    return (
      <View style={s.prod}>
        <Image source={productImg(p)} style={s.prodImg} accessibilityLabel={p.name} />
        <View style={{ flex: 1 }}>
          <Text style={s.prodName} numberOfLines={1}>{p.name}</Text>
          <Text style={s.prodUnit}>{p.unit}</Text>
          <Text style={s.prodPrice}>{inr(p.price)}</Text>
        </View>
        {!p.stock ? <Text style={s.oos}>{t('outOfStock')}</Text>
          : qty === 0
            ? <TouchableOpacity style={s.add} onPress={() => setQty(p.storeId, p.id, 1)}><Text style={s.addT}>{t('add')}</Text></TouchableOpacity>
            : <View style={s.step}>
                <TouchableOpacity style={s.stepB} onPress={() => setQty(p.storeId, p.id, qty - 1)}><Text style={s.stepT}>−</Text></TouchableOpacity>
                <Text style={s.stepQ}>{qty}</Text>
                <TouchableOpacity style={s.stepB} onPress={() => setQty(p.storeId, p.id, qty + 1)}><Text style={s.stepT}>+</Text></TouchableOpacity>
              </View>}
      </View>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      <AppHeader cartCount={totalItems} onCart={() => firstCartStore && nav('checkout', { storeId: firstCartStore.id })} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={s.searchWrap}>
          <TextInput style={s.search} placeholder={t('searchPlaceholder')} placeholderTextColor="#9aa398"
            value={q} onChangeText={setQ} />
        </View>

        <View style={s.hero}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroT}>{t('heroTitle')}</Text>
            <TouchableOpacity style={s.heroBtn} onPress={() => nav('store', { storeId: homeStore.id })}>
              <Text style={s.heroBtnT}>{t('shopDeals')}</Text>
            </TouchableOpacity>
          </View>
          <Image source={HERO_IMG} style={s.heroImg} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.cats}>
          {['All', ...CATS].map(c => (
            <TouchableOpacity key={c} style={s.cat} onPress={() => setCat(c)}>
              <Image source={c === 'All' ? catImg('Pantry') : catImg(c)}
                style={[s.catImg, cat === c && s.catImgOn]} />
              <Text style={[s.catT, cat === c && s.catTOn]} numberOfLines={2}>{t(c)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={s.h2}>{t('popularProducts')}</Text>
        {popular.filter(p => cat === 'All' || p.category === cat).slice(0, 5).map(p => <ProdRow key={p.id} p={p} />)}

        <Text style={s.h2}>{t('shopByStore')}</Text>
        {stores.map(st => {
          const n = cartCount(getCart(st.id))
          return (
            <TouchableOpacity key={st.id} style={s.store} activeOpacity={0.85}
              onPress={() => nav('store', { storeId: st.id })}>
              <Image source={STORE_COVER[st.id]} style={s.storeImg} />
              <View style={{ flex: 1 }}>
                <Text style={s.storeName}>{st.name}</Text>
                <Text style={s.storeTag} numberOfLines={1}>{st.tagline}</Text>
                <Text style={s.storeMeta}>★ {st.rating} · {inr(st.deliveryFee)} · {st.etaMin}–{st.etaMax} min</Text>
              </View>
              {n > 0 && <View style={s.badge}><Text style={s.badgeT}>{n}</Text></View>}
            </TouchableOpacity>
          )
        })}
        {!stores.length && <Text style={s.empty}>{t('noStores')} "{q}"</Text>}

        {again.length > 0 && <>
          <Text style={s.h2}>{t('buyAgain')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {again.map(p => (
              <TouchableOpacity key={p.id} style={s.mini} onPress={() => nav('store', { storeId: p.storeId })}>
                <Image source={productImg(p)} style={s.miniImg} accessibilityLabel={p.name} />
                <Text style={s.miniN} numberOfLines={2}>{p.name}</Text>
                <Text style={s.miniP}>{inr(p.price)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>}

        <Text style={s.h2}>{t('dealsToday')}</Text>
        {deals.slice(0, 4).map(p => <ProdRow key={p.id} p={p} />)}

        <Text style={s.ftr}>{t('footer')}</Text>
      </ScrollView>
      <TabBar active="home" onTab={onTab} cartCount={totalItems} />
    </View>
  )
}

const s = StyleSheet.create({
  searchWrap: { paddingHorizontal: 16, paddingTop: 14 },
  search: { backgroundColor: '#f3f6f3', borderWidth: 1.4, borderColor: C.line, borderRadius: 99, paddingHorizontal: 18, paddingVertical: 13, fontSize: 15 },
  hero: { flexDirection: 'row', marginHorizontal: 16, marginTop: 16, backgroundColor: C.greenDk, borderRadius: 18, overflow: 'hidden', minHeight: 130 },
  heroT: { color: '#fff', fontSize: 21, fontWeight: '800', padding: 18, paddingBottom: 0, lineHeight: 26 },
  heroBtn: { alignSelf: 'flex-start', margin: 16, marginTop: 12, backgroundColor: C.orange, borderRadius: 99, paddingHorizontal: 18, paddingVertical: 9 },
  heroBtnT: { color: '#fff', fontWeight: '800', fontSize: 13.5 },
  heroImg: { width: 130, height: '100%', opacity: 0.95 },
  cats: { paddingHorizontal: 16, paddingTop: 18, gap: 16 },
  cat: { width: 70, alignItems: 'center' },
  catImg: { width: 58, height: 58, borderRadius: 29, borderWidth: 3, borderColor: 'transparent' },
  catImgOn: { borderColor: C.green },
  catT: { fontSize: 10.5, fontWeight: '700', color: C.ink2, marginTop: 6, textAlign: 'center', lineHeight: 13 },
  catTOn: { color: C.green },
  h2: { fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 24, marginBottom: 12, paddingHorizontal: 16 },
  prod: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line },
  prodImg: { width: 54, height: 54, borderRadius: 12 },
  prodName: { fontSize: 14.5, fontWeight: '700', color: C.green },
  prodUnit: { fontSize: 11.5, color: C.grey, marginTop: 2 },
  prodPrice: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 3 },
  add: { backgroundColor: C.green, borderRadius: 99, paddingHorizontal: 18, paddingVertical: 9 },
  addT: { color: '#fff', fontWeight: '800', fontSize: 13.5 },
  step: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.green, borderRadius: 99, overflow: 'hidden' },
  stepB: { paddingHorizontal: 11, paddingVertical: 7 },
  stepT: { color: '#fff', fontWeight: '800', fontSize: 16 },
  stepQ: { color: '#fff', fontWeight: '800', fontSize: 13.5, minWidth: 16, textAlign: 'center' },
  oos: { fontSize: 10.5, fontStyle: 'italic', color: C.grey },
  store: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 11, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line },
  storeImg: { width: 56, height: 56, borderRadius: 12 },
  storeName: { fontSize: 16, fontWeight: '800', color: C.ink },
  storeTag: { fontSize: 12.5, color: C.grey, marginTop: 2 },
  storeMeta: { fontSize: 12.5, color: C.grey, marginTop: 4 },
  badge: { backgroundColor: C.green, borderRadius: 99, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeT: { color: '#fff', fontWeight: '800', fontSize: 12 },
  mini: { width: 120, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 10 },
  miniImg: { width: '100%', height: 80, borderRadius: 10 },
  miniN: { fontSize: 12.5, fontWeight: '600', color: C.green, marginTop: 6, height: 32 },
  miniP: { fontSize: 14, fontWeight: '800', color: C.ink },
  empty: { textAlign: 'center', color: C.grey, padding: 30 },
  ftr: { textAlign: 'center', color: '#a5a59f', fontSize: 11, marginTop: 26, paddingHorizontal: 30 }
})
