import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom'
import { Header, Logo, inr, Ico } from './shared.jsx'
import { LangProvider, LangToggle, useLang } from './i18n.jsx'
import { AuthProvider, useAuth } from './auth.jsx'
import CustomerStores from './customer.jsx'
import { CustomerStore, CustomerCheckout, CustomerOrder, CustomerOrders } from './customer.jsx'
import ShopperApp, { ShopperOrder } from './shopper.jsx'
import StorePortal from './store.jsx'
import AdminConsole from './admin.jsx'
import LoginPage from './Login.jsx'
import RegisterPage from './Register.jsx'
import './styles.css'

function RequireAuth({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}

function Launcher() {
  const { t } = useLang()
  const { user, logout } = useAuth()
  const mods = [
    { to: '/customer', ico: 'bag', t: t('customerApp'), d: 'Browse Uzhavar Pay vegetables, add to cart, pick a delivery slot, pay, and track your order.' },
    { to: '/shopper', ico: 'scooter', t: t('shopperApp'), d: 'Go online, accept batches, pick items, mark out-of-stock substitutions, and deliver with proof.' },
    { to: '/store', ico: 'store', t: t('storePortal'), d: 'Manage the Uzhavar Pay catalog, prices, and stock. Watch the live order queue.' },
    { to: '/admin', ico: 'chart', t: t('adminConsole'), d: 'KPI dashboard, dispatch board, assign shoppers, refunds, and audit trail.' }
  ]
  return (
    <div className="page">
      <div className="switcher">
        <span className="switcher-label">{t('modules')} →</span>
        <Link to="/customer" className="sw">{t('customerApp')}</Link>
        <Link to="/shopper" className="sw">{t('shopperApp')}</Link>
        <Link to="/store" className="sw">{t('storePortal')}</Link>
        <Link to="/admin" className="sw">{t('adminConsole')}</Link>
        {user ? (
          <span style={{ marginLeft: 'auto' }}>
            <button onClick={logout} style={{ background: 'none', border: '1px solid #d9d7cf', borderRadius: 6, padding: '4px 10px', fontSize: 12, color: '#d93025', cursor: 'pointer' }}>{t('signOut') || 'Sign out'}</button>
            <span style={{ marginLeft: '10px' }}><LangToggle /></span>
          </span>
        ) : (
          <span style={{ marginLeft: 'auto' }}><LangToggle /></span>
        )}
      </div>
      <header className="hdr"><div className="hdr-brand"><Logo /></div></header>
      <section className="hero">
        <h1>{t('heroH1a')} <em>{t('heroH1b')}</em></h1>
        <p>{t('heroP')}</p>
        <div className="hero-cta">
          <Link className="btn btn-lg" to="/customer"><Ico n="bag" s={17} /> {t('startCustomer')}</Link>
          <Link className="btn btn-ghost btn-lg" to="/shopper"><Ico n="scooter" s={17} /> {t('startShopper')}</Link>
        </div>
      </section>
      <section className="mod-grid">
        {mods.map(m => (
          <Link key={m.to} to={m.to} className="mod-card">
            <div className="mod-ico"><Ico n={m.ico} s={26} /></div>
            <h3>{m.t}</h3><p>{m.d}</p><span className="mod-go">{t('view')} →</span>
          </Link>
        ))}
      </section>
      <section className="how">
        <h2>{t('runLoop')}</h2>
        <ol>
          <li><b>Customer</b> → open the Uzhavar Pay store, add vegetables to cart, checkout with a delivery slot.</li>
          <li><b>Shopper</b> → go online, accept a batch, mark items picked — mark one <i>out of stock</i> to propose a substitution.</li>
          <li><b>Customer</b> → approve the substitution on your tracking page, chat with the shopper, watch the live map.</li>
          <li><b>Shopper</b> → checkout → start delivery → mark delivered with photo or OTP proof.</li>
          <li><b>Admin</b> → watch KPIs, assign shoppers to orders, issue refunds, review the audit trail.</li>
        </ol>
        <p className="fine">Uzhavar Pay store · 18 listed vegetables · realtime via SSE. Prices in ₹.</p>
      </section>
      <footer className="ftr">{t('footer')}</footer>
    </div>
  )
}

function NotFound() {
  const { t } = useLang()
  return <div className="page"><Header /><div className="loading">404 — <Link to="/">{t('backLauncher')}</Link></div></div>
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LangProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Launcher />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/customer" element={<RequireAuth role="customer"><CustomerStores /></RequireAuth>} />
            <Route path="/customer/store/:id" element={<RequireAuth role="customer"><CustomerStore /></RequireAuth>} />
            <Route path="/customer/checkout/:id" element={<RequireAuth role="customer"><CustomerCheckout /></RequireAuth>} />
            <Route path="/customer/order/:id" element={<RequireAuth role="customer"><CustomerOrder /></RequireAuth>} />
            <Route path="/customer/orders" element={<RequireAuth role="customer"><CustomerOrders /></RequireAuth>} />
            <Route path="/shopper" element={<RequireAuth role="shopper"><ShopperApp /></RequireAuth>} />
            <Route path="/shopper/order/:id" element={<RequireAuth role="shopper"><ShopperOrder /></RequireAuth>} />
            <Route path="/store" element={<RequireAuth role="admin"><StorePortal /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth role="admin"><AdminConsole /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LangProvider>
  </React.StrictMode>
)
