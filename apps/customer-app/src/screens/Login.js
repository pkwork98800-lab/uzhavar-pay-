import React, { useState } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, StatusBar } from 'react-native'
import { C } from '../api'
import { useAuth } from '../auth'
import { useLang } from '../i18n'

export default function LoginScreen({ nav }) {
  const { t } = useLang()
  const { login, register } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const handleSubmit = async () => {
    setErr('')
    setBusy(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register({ name: email.split('@')[0], email, password, phone: '' })
      }
      nav('home', {}, true)
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f7faf7' }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <View style={s.brand}>
          <View style={s.logoBox}>
            <Text style={s.logoText}>U</Text>
          </View>
          <Text style={s.appName}>Uzhavar Pay</Text>
          <Text style={s.tagline}>Farm fresh vegetables at fair prices</Text>
        </View>

        <View style={s.card}>
          <Text style={s.title}>{mode === 'login' ? t('signIn') || 'Sign in' : t('createAccount') || 'Create account'}</Text>
          <Text style={s.subtitle}>{mode === 'login' ? 'Welcome back to Uzhavar Pay' : 'Join Uzhavar Pay today'}</Text>

          <TextInput
            style={s.input}
            placeholder={t('email') || 'Email'}
            placeholderTextColor="#9aa398"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCompleteType="email"
          />
          <TextInput
            style={[s.input, { marginTop: 12 }]}
            placeholder={t('password') || 'Password'}
            placeholderTextColor="#9aa398"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCompleteType="password"
          />
          {err && <Text style={s.err}>{err}</Text>}
          <TouchableOpacity style={s.btn} onPress={handleSubmit} disabled={busy}>
            <Text style={s.btnText}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</Text>
          </TouchableOpacity>
        </View>

        <View style={s.footer}>
          <Text style={s.footerText}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
              <Text style={s.footerLink}>{mode === 'login' ? 'Create account' : 'Sign in'}</Text>
            </TouchableOpacity>
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingVertical: 24 },
  brand: { alignItems: 'center', marginBottom: 30 },
  logoBox: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  logoText: { fontSize: 26, color: '#fff', fontWeight: '900' },
  appName: { fontSize: 22, fontWeight: '900', color: C.greenDk, marginBottom: 4 },
  tagline: { fontSize: 13, color: C.grey },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: C.line },
  title: { fontSize: 20, fontWeight: '900', color: C.ink, marginBottom: 6 },
  subtitle: { fontSize: 13, color: C.grey, marginBottom: 20 },
  input: { backgroundColor: '#f3f6f3', borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: C.ink },
  err: { color: C.red, fontSize: 12, marginTop: 8, marginBottom: 14 },
  btn: { backgroundColor: C.green, borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  footer: { alignItems: 'center', marginTop: 20 },
  footerText: { fontSize: 13, color: C.grey },
  footerLink: { color: C.green, fontWeight: '900' },
})
