// Uzhavar Pay — Login page (web)
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { Logo, Ico } from './shared.jsx'
import { useAuth } from './auth.jsx'

export default function LoginPage() {
  const { t } = useLang()
  const { login, logout } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await login(email, password)
      if (role === 'admin') nav('/admin')
      else if (role === 'shopper') nav('/shopper')
      else nav('/customer')
    } catch (errMsg) { setErr(errMsg) }
    setBusy(false)
  }

  return (
    <div className="page">
      <div style={{ maxWidth: 400, margin: '60px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Logo size={40} />
          <h1 style={{ marginTop: 12, color: '#0c3d1f' }}>Uzhavar Pay</h1>
          <p style={{ color: '#6b7a6e', fontSize: 13 }}>{t('signIn') || 'Sign in to continue'}</p>
        </div>

        <div style={{
          background: '#fff', border: '1px solid #e8ede8', borderRadius: 14, padding: 24
        }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 6, color: '#12291a' }}>{t('email') || 'Email'}</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{ width: '100%', padding: 10, border: '1.4px solid #e8ede8', borderRadius: 10, fontSize: 14, marginBottom: 14, boxSizing: 'border-box' }} />

          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 6, color: '#12291a' }}>{t('password') || 'Password'}</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{ width: '100%', padding: 10, border: '1.4px solid #e8ede8', borderRadius: 10, fontSize: 14, marginBottom: 16, boxSizing: 'border-box' }} />

          <label style={{ display: 'block', fontSize: 13, fontWeight: '700', marginBottom: 8, color: '#12291a' }}>Sign in as</label>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            {['customer', 'shopper', 'admin'].map(r => (
              <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', flex: 1 }}>
                <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} />
                {r === 'customer' ? t('customerApp') || 'Customer' : r === 'shopper' ? t('shopperApp') || 'Shopper / Rider' : t('adminConsole') || 'Admin'}
              </label>
            ))}
          </div>

          {err && <div style={{ color: '#d93025', fontSize: 12, marginBottom: 12, background: '#fde8e6', padding: 8, borderRadius: 6 }}>{err}</div>}

          <button onClick={handleSubmit} disabled={busy}
            style={{ width: '100%', background: '#1f7a25', color: '#fff', border: 'none', padding: 12, borderRadius: 10, fontSize: 15, fontWeight: '800', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <p style={{ marginTop: 16, fontSize: 12, color: '#6b7a6e', textAlign: 'center' }}>
            Don't have an account? <Link to="/register" style={{ color: '#1f7a25', fontWeight: '700' }}>{t('register') || 'Register'}</Link>
          </p>
          <p style={{ marginTop: 8, fontSize: 11, color: '#9aa398', textAlign: 'center' }}>
            Admin: admin@uzhavarpay.in / Admin@12345
          </p>
        </div>
      </div>
    </div>
  )
}
