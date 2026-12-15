// Uzhavar Pay — Register page (web)
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { Logo } from './shared.jsx'
import { useAuth } from './auth.jsx'

export default function RegisterPage() {
  const { t } = useLang()
  const { login } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await apiRegister(form.name, form.email, form.password, form.phone)
      nav('/customer')
    } catch (errMsg) { setErr(errMsg) }
    setBusy(false)
  }

  return (
    <div className="page">
      <div style={{ maxWidth: 400, margin: '60px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Logo size={40} />
          <h1 style={{ marginTop: 12, color: '#0c3d1f' }}>Uzhavar Pay</h1>
          <p style={{ color: '#6b7a6e', fontSize: 13 }}>{t('createAccount') || 'Create an account'}</p>
        </div>

        <div style={{
          background: '#fff', border: '1px solid #e8ede8', borderRadius: 14, padding: 24
        }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 6, color: '#12291a' }}>{t('fullName') || 'Full name'}</label>
          <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder="Saravanan"
            style={{ width: '100%', padding: 10, border: '1.4px solid #e8ede8', borderRadius: 10, fontSize: 14, marginBottom: 14, boxSizing: 'border-box' }} />

          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 6, color: '#12291a' }}>{t('email') || 'Email'}</label>
          <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
            style={{ width: '100%', padding: 10, border: '1.4px solid #e8ede8', borderRadius: 10, fontSize: 14, marginBottom: 14, boxSizing: 'border-box' }} />

          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 6, color: '#12291a' }}>{t('phone') || 'Phone'}</label>
          <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 99999 00000"
            style={{ width: '100%', padding: 10, border: '1.4px solid #e8ede8', borderRadius: 10, fontSize: 14, marginBottom: 14, boxSizing: 'border-box' }} />

          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 6, color: '#12291a' }}>{t('password') || 'Password'}</label>
          <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
            placeholder="•••••••• (min 8 chars)"
            style={{ width: '100%', padding: 10, border: '1.4px solid #e8ede8', borderRadius: 10, fontSize: 14, marginBottom: 16, boxSizing: 'border-box' }} />

          {err && <div style={{ color: '#d93025', fontSize: 12, marginBottom: 12, background: '#fde8e6', padding: 8, borderRadius: 6 }}>{err}</div>}

          <button onClick={handleSubmit} disabled={busy}
            style={{ width: '100%', background: '#1f7a25', color: '#fff', border: 'none', padding: 12, borderRadius: 10, fontSize: 15, fontWeight: '800', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}>
            {busy ? 'Creating…' : 'Create account'}
          </button>

          <p style={{ marginTop: 16, fontSize: 12, color: '#6b7a6e', textAlign: 'center' }}>
            Already have an account? <Link to="/login" style={{ color: '#1f7a25', fontWeight: '700' }}>{t('signIn') || 'Sign in'}</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

async function apiRegister(name, email, password, phone) {
  const res = await fetch((import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, phone })
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j.error || 'Registration failed')
  // Auto-login after registration
  const res2 = await fetch((import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  const j2 = await res2.json()
  if (!res2.ok) throw new Error(j2.error || 'Login failed')
  try { localStorage.setItem('uzhavar:token', j2.token) } catch {}
  return j2
}
