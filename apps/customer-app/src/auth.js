// Uzhavar Pay — Customer app auth (Expo/React Native)
import { createContext, useContext, useState, useEffect } from 'react'
import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'uzhavar:token'
const AuthCtx = createContext({ user: null, token: null, login: () => {}, logout: () => {}, loading: true })

const API_BASE = process.env.EXPO_PUBLIC_API_URL || ''

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const t = await SecureStore.getItemAsync(TOKEN_KEY)
        if (t) {
          const res = await fetch(API_BASE + '/api/auth/me', {
            headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }
          })
          if (res.ok) {
            const j = await res.json()
            setUser(j.user)
          } else {
            await SecureStore.deleteItemAsync(TOKEN_KEY)
          }
        }
      } catch { /* noop */ }
      setLoading(false)
    }
    load()
  }, [])

  const login = async (email, password) => {
    const res = await fetch(API_BASE + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Login failed')
    const { user: u, token } = await res.json()
    await SecureStore.setItemAsync(TOKEN_KEY, token)
    setUser(u)
    return { user: u, token }
  }

  const register = async ({ name, email, password, phone }) => {
    const res = await fetch(API_BASE + '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone })
    })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Registration failed')
    const { user: u, token } = await res.json()
    await SecureStore.setItemAsync(TOKEN_KEY, token)
    setUser(u)
    return { user: u, token }
  }

  const logout = async () => {
    try { await SecureStore.deleteItemAsync(TOKEN_KEY) } catch {}
    setUser(null)
  }

  return (
    <AuthCtx.Provider value={{ user, token: null, login, register, logout, loading }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    try {
      const t = await SecureStore.getItemAsync(TOKEN_KEY)
      if (t) headers['Authorization'] = 'Bearer ' + t
    } catch { /* noop */ }
  }
  const res = await fetch(API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j.error || res.statusText)
  return j
}

export const act = (orderId, actor, type, payload = {}) =>
  api(`/api/orders/${orderId}/action`, { method: 'POST', body: { actor, type, payload }, auth: true })
