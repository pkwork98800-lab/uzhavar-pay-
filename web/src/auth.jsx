// Uzhavar Pay — Auth context provider (web)
import { createContext, useContext, useState, useEffect } from 'react'
import { api, getToken, setToken, clearToken, AuthCtx } from './shared.jsx'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = getToken()
    if (t) {
      api('/api/auth/me', { auth: true })
        .then(({ user }) => { setUser(user); setLoading(false) })
        .catch(() => { clearToken(); setUser(null); setLoading(false) })
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    const { user: u, token } = await api('/api/auth/login', { method: 'POST', body: { email, password }, auth: false })
    setToken(token)
    setUser(u)
    return { user: u, token }
  }

  const logout = () => {
    clearToken()
    setUser(null)
  }

  return (
    <AuthCtx.Provider value={{ user, token: getToken(), login, logout, loading }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
