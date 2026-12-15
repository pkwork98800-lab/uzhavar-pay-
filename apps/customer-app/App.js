import React, { useEffect, useState } from 'react'
import { View, Text, ActivityIndicator, Image, StyleSheet, TouchableOpacity } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { api, C } from './src/api'
import { LangProvider, useLang } from './src/i18n'
import { AuthProvider, useAuth } from './src/auth'
import Home from './src/screens/Home'
import Store from './src/screens/Store'
import Checkout from './src/screens/Checkout'
import Tracking from './src/screens/Tracking'
import Orders from './src/screens/Orders'
import LoginScreen from './src/screens/Login'

function Splash() {
  const { t } = useLang()
  return (
    <View style={s.load}>
      <Image source={require('./assets/logo.png')} style={{ width: 260, height: 72 }} resizeMode="contain" />
      <ActivityIndicator color={C.green} style={{ marginTop: 22 }} />
      <Text style={s.sub}>{t('connecting')}</Text>
    </View>
  )
}

function Root() {
  const { user, loading } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [stack, setStack] = useState([{ name: 'home' }])
  const route = stack[stack.length - 1]

  const nav = (name, params = {}, replace = false) =>
    setStack(s => replace
      ? [...s.slice(0, -1), { name, ...params }]
      : [...s, { name, ...params }])
  const back = () => setStack(s => (s.length > 1 ? s.slice(0, -1) : s))

  const reload = () => {
    setError(null)
    api('/api/catalog/bootstrap').then(d => { setData(d); setError(null) }).catch(e => setError(e.message))
  }

  useEffect(() => {
    let alive = true
    const load = () => api('/api/catalog/bootstrap').then(d => { if (alive) { setData(d); setError(null) } }).catch(e => { if (alive) setError(e.message) })
    load()
    const t = setInterval(load, 2500)
    return () => { alive = false; clearInterval(t) }
  }, [])

  if (loading || (!data && !error)) return <Splash />

  if (error && !data) return (
    <View style={s.load}>
      <Image source={require('./assets/logo.png')} style={{ width: 260, height: 72 }} resizeMode="contain" />
      <Text style={{ color: C.red, marginTop: 22, textAlign: 'center' }}>{t('connectError') || 'Cannot connect to Uzhavar Pay store. Check your internet and try again.'}</Text>
      <TouchableOpacity style={s.retry} onPress={reload}><Text style={s.retryText}>{t('retry') || 'Retry'}</Text></TouchableOpacity>
    </View>
  )

  const initialRoute = user ? 'home' : 'login'
  if (stack.length === 1 && stack[0].name === 'home' && !user) {
    setStack([{ name: 'login' }])
  }

  const props = { data, nav, back, route }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      {route.name === 'home' && <Home {...props} />}
      {route.name === 'store' && <Store {...props} />}
      {route.name === 'checkout' && <Checkout {...props} />}
      {route.name === 'tracking' && <Tracking {...props} />}
      {route.name === 'orders' && <Orders {...props} />}
      {route.name === 'login' && <LoginScreen {...props} />}
    </View>
  )
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </LangProvider>
  )
}

const s = StyleSheet.create({
  load: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  sub: { marginTop: 12, color: C.grey, fontSize: 13 },
  retry: { marginTop: 12, backgroundColor: C.greenDk, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 14 }
})
