// In-memory cart store (module singleton) with pub/sub — survives screen changes
let carts = {}
const subs = new Set()
const notify = () => subs.forEach(f => f())

export const getCart = storeId => carts[storeId] || {}

export function setQty(storeId, productId, qty) {
  const c = { ...(carts[storeId] || {}) }
  if (qty <= 0) delete c[productId]
  else c[productId] = qty
  carts[storeId] = c
  notify()
}

export function clearCart(storeId) {
  carts[storeId] = {}
  notify()
}

export const subscribe = fn => { subs.add(fn); return () => subs.delete(fn) }
export const cartCount = c => Object.values(c).reduce((a, b) => a + b, 0)
