import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native'
import { C } from './api'
import { useLang } from './i18n'

/* category photography */
export const CAT_IMG = {
  'Fruits & Vegetables': require('../assets/cat/fruits-veg.jpg'),
  'Dairy & Eggs': require('../assets/cat/dairy-eggs.jpg'),
  'Bakery': require('../assets/cat/bakery.jpg'),
  'Meat & Seafood': require('../assets/cat/meat-seafood.jpg'),
  'Pantry': require('../assets/cat/pantry.jpg'),
  'Snacks': require('../assets/cat/snacks.jpg'),
  'Beverages': require('../assets/cat/beverages.jpg'),
  'Frozen': require('../assets/cat/frozen.jpg'),
  'Household': require('../assets/cat/household.jpg'),
  'Personal Care': require('../assets/cat/personal-care.jpg'),
}
export const catImg = c => CAT_IMG[c] || CAT_IMG['Pantry']

/* product photos — locally bundled, no external image calls */
const PRODUCT_IMG = {
  "Bananas": require('../assets/products/bananas.jpg'),
  "Tomatoes": require('../assets/products/tomatoes.jpg'),
  "Avocado": require('../assets/products/avocado.jpg'),
  "Spinach": require('../assets/products/spinach.jpg'),
  "Apples": require('../assets/products/apples.jpg'),
  "Onions": require('../assets/products/onions.jpg'),
  "Whole Milk": require('../assets/products/whole-milk.jpg'),
  "Greek Yogurt": require('../assets/products/greek-yogurt.jpg'),
  "Large Eggs (12)": require('../assets/products/large-eggs-12.jpg'),
  "Salted Butter": require('../assets/products/salted-butter.jpg'),
  "Cheddar Cheese": require('../assets/products/cheddar-cheese.jpg'),
  "Fresh Cream": require('../assets/products/fresh-cream.jpg'),
  "Sourdough Bread": require('../assets/products/sourdough-bread.jpg'),
  "Croissants (4)": require('../assets/products/croissants-4.jpg'),
  "Bagels (6)": require('../assets/products/bagels-6.jpg'),
  "Chocolate Muffins (2)": require('../assets/products/chocolate-muffins-2.jpg'),
  "Pita Bread": require('../assets/products/pita-bread.jpg'),
  "Chicken Breast": require('../assets/products/chicken-breast.jpg'),
  "Salmon Fillet": require('../assets/products/salmon-fillet.jpg'),
  "Minced Beef": require('../assets/products/minced-beef.jpg'),
  "Prawns": require('../assets/products/prawns.jpg'),
  "Basmati Rice": require('../assets/products/basmati-rice.jpg'),
  "Pasta": require('../assets/products/pasta.jpg'),
  "Olive Oil": require('../assets/products/olive-oil.jpg'),
  "Tomato Sauce": require('../assets/products/tomato-sauce.jpg'),
  "Peanut Butter": require('../assets/products/peanut-butter.jpg'),
  "Coffee Beans": require('../assets/products/coffee-beans.jpg'),
  "Potato Chips": require('../assets/products/potato-chips.jpg'),
  "Dark Chocolate": require('../assets/products/dark-chocolate.jpg'),
  "Mixed Nuts": require('../assets/products/mixed-nuts.jpg'),
  "Popcorn": require('../assets/products/popcorn.jpg'),
  "Orange Juice": require('../assets/products/orange-juice.jpg'),
  "Sparkling Water": require('../assets/products/sparkling-water.jpg'),
  "Green Tea (20)": require('../assets/products/green-tea-20.jpg'),
  "Cola (6)": require('../assets/products/cola-6.jpg'),
  "Vanilla Ice Cream": require('../assets/products/vanilla-ice-cream.jpg'),
  "Frozen Peas": require('../assets/products/frozen-peas.jpg'),
  "Pizza Margherita": require('../assets/products/pizza-margherita.jpg'),
  "Fish Fingers (12)": require('../assets/products/fish-fingers-12.jpg'),
  "Dish Soap": require('../assets/products/dish-soap.jpg'),
  "Paper Towels (2)": require('../assets/products/paper-towels-2.jpg'),
  "Laundry Detergent": require('../assets/products/laundry-detergent.jpg'),
  "Trash Bags (30)": require('../assets/products/trash-bags-30.jpg'),
  "Shampoo": require('../assets/products/shampoo.jpg'),
  "Toothpaste": require('../assets/products/toothpaste.jpg'),
  "Hand Soap": require('../assets/products/hand-soap.jpg'),
  "Deodorant": require('../assets/products/deodorant.jpg'),
}
export const productImg = p => (p && PRODUCT_IMG[p.name]) || catImg(p?.category)
export const STORE_COVER = {
  s1: require('../assets/covers/freshmart.jpg'),
}
export const HERO_IMG = require('../assets/cat/fruits-veg.jpg')

/* ---------------- header: logo + lang toggle ---------------- */
export function AppHeader({ cartCount: n = 0, onCart }) {
  const { lang, setLang } = useLang()
  return (
    <View style={s.hdr}>
      <Image source={require('../assets/logo.png')} style={s.logo} resizeMode="contain" />
      <View style={s.langRow}>
        <TouchableOpacity style={[s.langB, lang === 'en' && s.langOn]} onPress={() => setLang('en')}>
          <Text style={[s.langT, lang === 'en' && s.langTOn]}>EN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.langB, lang === 'ta' && s.langOn]} onPress={() => setLang('ta')}>
          <Text style={[s.langT, lang === 'ta' && s.langTOn]}>தமிழ்</Text>
        </TouchableOpacity>
      </View>
      {onCart && (
        <TouchableOpacity style={s.cartChip} onPress={onCart}>
          <Text style={s.cartT}>🛒{n > 0 ? ` ${n}` : ''}</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

/* ---------------- bottom tab bar ---------------- */
const TABS = [
  ['home', '⌂', 'home'], ['catalog', '▦', 'catalog'], ['orders', '🧾', 'orders'],
  ['cart', '🛒', 'cart'], ['profile', '○', 'profile'],
]
export function TabBar({ active, onTab, cartCount: n = 0 }) {
  const { t } = useLang()
  return (
    <View style={s.tabbar}>
      {TABS.map(([k, ico, label]) => (
        <TouchableOpacity key={k} style={s.tab} onPress={() => onTab(k)}>
          <View style={[s.tabIco, active === k && s.tabIcoOn]}>
            <Text style={[s.tabIcoT, active === k && s.tabIcoTOn]}>{ico}</Text>
            {k === 'cart' && n > 0 && <View style={s.tabBadge}><Text style={s.tabBadgeT}>{n}</Text></View>}
          </View>
          <Text style={[s.tabT, active === k && s.tabTOn]}>{t(label)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  hdr: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', paddingHorizontal: 14, paddingTop: 52, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  logo: { height: 40, width: 150 },
  langRow: { flexDirection: 'row', backgroundColor: '#eef3ee', borderRadius: 99, padding: 2, marginLeft: 'auto' },
  langB: { borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5 },
  langOn: { backgroundColor: C.green },
  langT: { fontSize: 12, fontWeight: '800', color: C.grey },
  langTOn: { color: '#fff' },
  cartChip: { backgroundColor: '#eef3ee', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  cartT: { fontSize: 14, fontWeight: '800', color: C.ink },
  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 22, paddingTop: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabIco: { width: 44, height: 30, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  tabIcoOn: { backgroundColor: C.green },
  tabIcoT: { fontSize: 16, color: C.grey },
  tabIcoTOn: { color: '#fff' },
  tabT: { fontSize: 10.5, color: C.grey, fontWeight: '600' },
  tabTOn: { color: C.green, fontWeight: '800' },
  tabBadge: { position: 'absolute', top: -4, right: 2, backgroundColor: C.orange, borderRadius: 99, minWidth: 17, height: 17, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabBadgeT: { color: '#fff', fontSize: 10, fontWeight: '800' },
})
