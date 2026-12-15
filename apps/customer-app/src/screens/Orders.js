import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native'
import { C, inr, STATUS } from '../api'
import { AppHeader, STORE_COVER } from '../ui'
import { useLang } from '../i18n'

export default function Orders({ data, nav, back }) {
  const { t } = useLang()
  const orders = [...data.orders].sort((a, b) => b.createdAt - a.createdAt)
  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ padding: 14 }}>
        <Text style={s.title}>{t('yourOrders')}</Text>
        {orders.map(o => {
          const store = data.stores.find(x => x.id === o.storeId)
          return (
            <TouchableOpacity key={o.id} style={s.row} onPress={() => nav('tracking', { orderId: o.id })}>
              <Image source={STORE_COVER[store?.id]} style={s.storeImg} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{store?.name}</Text>
                <Text style={s.meta}>{o.id} · {o.items.length} {t('items')} · {new Date(o.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}{o.rating ? ` · ★ ${o.rating}` : ''}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 5 }}>
                <Text style={s.total}>{inr(o.total)}</Text>
                <View style={[s.pill, { backgroundColor: STATUS[o.status][1] }]}>
                  <Text style={[s.pillT, { color: STATUS[o.status][2] }]}>{t(STATUS[o.status][0])}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )
        })}
        {!orders.length && <Text style={{ textAlign: 'center', color: C.grey, padding: 40 }}>{t('noProducts')}</Text>}
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 11 },
  storeImg: { width: 48, height: 48, borderRadius: 12 },
  name: { fontSize: 15, fontWeight: '800', color: C.ink },
  meta: { fontSize: 12, color: C.grey, marginTop: 3 },
  total: { fontSize: 15, fontWeight: '800', color: C.ink },
  pill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillT: { fontSize: 10.5, fontWeight: '800' }
})
