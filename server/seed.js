// Uzhavar Pay — production seed
import { getDb, saveDb } from './db.js';

const CATALOG = [
  ['Tomato', 'kg', 35, '🍅'],
  ['Brinjal', 'kg', 65, '🍆'],
  ['Small onion', 'kg', 80, '🧅'],
  ['Big onion', 'kg', 70, '🧅'],
  ['Beetroot', 'kg', 60, '🫜'],
  ['Carrot', 'kg', 55, '🥕'],
  ['Beans', 'kg', 110, '🫛'],
  ['Potato', 'kg', 34, '🥔'],
  ['Green chilli', 'kg', 45, '🌶️'],
  ['Cabbage', 'kg', 30, '🥬'],
  ['Ginger', 'kg', 80, '🫚'],
  ['Coconut', 'kg', 65, '🥥'],
  ["Lady's finger", 'kg', 45, '🥬'],
  ['Radish', 'kg', 35, '🫜'],
  ['Drumstick', 'kg', 90, '🌿'],
  ['Pumpkin', 'kg', 20, '🎃'],
  ['Ridge gourd', 'kg', 55, '🥒'],
  ['Lemon', 'each', 10, '🍋'],
];

const STORE = {
  name: 'Uzhavar Pay',
  slug: 'uzhavar-pay',
  tagline: 'Fresh vegetables at fair prices',
  address: 'Bengaluru, Karnataka',
  hours: 'Open daily',
  delivery_fee: 0,
  min_basket: 0,
  eta_min: 30,
  eta_max: 45,
  store_x: 45,
  store_y: 48,
  rating: 0,
  reviews: 0,
};

const SHOPPERS = [
  { name: 'Amit Kumar', phone: '+91 98000 10001', vehicle: 'Car', rating: 4.9, deliveries: 842 },
  { name: 'Ravi Singh', phone: '+91 98000 10002', vehicle: 'Scooter', rating: 4.7, deliveries: 517 },
];

function money(n) {
  return +(Math.round(n * 100) / 100).toFixed(2);
}

export function seed() {
  const db = getDb();

  // Upsert store
  console.log('[seed] store params:', [STORE.name, STORE.slug, STORE.tagline, STORE.address, STORE.hours, STORE.delivery_fee, STORE.min_basket, STORE.eta_min, STORE.eta_max, STORE.store_x, STORE.store_y, STORE.rating, STORE.reviews]);
  db.run(
    `INSERT INTO stores (name, slug, tagline, address, hours, delivery_fee, min_basket, eta_min, eta_max, store_x, store_y, rating, reviews)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       name=excluded.name, tagline=excluded.tagline, address=excluded.address, hours=excluded.hours,
       delivery_fee=excluded.delivery_fee, min_basket=excluded.min_basket, eta_min=excluded.eta_min,
       eta_max=excluded.eta_max, store_x=excluded.store_x, store_y=excluded.store_y,
       rating=excluded.rating, reviews=excluded.reviews, updated_at=datetime('now')`,
    [STORE.name, STORE.slug, STORE.tagline, STORE.address, STORE.hours, STORE.delivery_fee, STORE.min_basket, STORE.eta_min, STORE.eta_max, STORE.store_x, STORE.store_y, STORE.rating, STORE.reviews]
  );

  const storeRow = db.get('SELECT id FROM stores WHERE slug = ?', [STORE.slug]);
  console.log('[seed] storeRow:', storeRow);
  const storeId = storeRow.id;

  // Upsert products idempotently for this store
  for (const [name, unit, price, emoji] of CATALOG) {
    console.log('[seed] product params:', [storeId, name, unit, money(price), 1, 'Fruits & Vegetables', emoji, null]);
    db.run(
      `INSERT INTO products (store_id, name, unit, price, stock, category, emoji, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(store_id, name) DO UPDATE SET
         unit=excluded.unit, price=excluded.price, stock=excluded.stock,
         category=excluded.category, emoji=excluded.emoji, image_url=excluded.image_url,
         updated_at=datetime('now')`,
      [storeId, name, unit, money(price), 1, 'Fruits & Vegetables', emoji, null]
    );
  }

  // Settings
  for (const [key, value, description] of [
    ['service_fee_pct', '5', 'Service fee percent of subtotal'],
    ['tax_pct', '8', 'Tax percent of subtotal'],
    ['free_delivery_threshold', '699', 'Free delivery over this subtotal'],
    ['peak_slot_surcharge', '20', 'Peak delivery slot surcharge (₹)'],
  ]) {
    console.log('[seed] settings params:', [key, value, description]);
    db.run(
      `INSERT INTO settings (key, value, description) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=datetime('now')`,
      [key, value, description]
    );
  }

  console.log(`[seed] Store "${STORE.name}" with ${CATALOG.length} products seeded (store id ${storeId}).`);

  // Seed shoppers
  for (const sp of SHOPPERS) {
    console.log('[seed] shopper params:', [sp.name, sp.phone, sp.vehicle, sp.rating, sp.deliveries]);
    db.run(
      `INSERT INTO shoppers (name, phone, vehicle, rating, deliveries, status, online)
       VALUES (?, ?, ?, ?, ?, 'approved', 0)
       ON CONFLICT(phone) DO UPDATE SET
         name=excluded.name, vehicle=excluded.vehicle, rating=excluded.rating, deliveries=excluded.deliveries,
         status=excluded.status, updated_at=datetime('now')`,
      [sp.name, sp.phone, sp.vehicle, sp.rating, sp.deliveries]
    );
  }
  console.log(`[seed] ${SHOPPERS.length} shoppers seeded.`);

  saveDb();
  return storeId;
}

export async function seedUsers() {
  const db = getDb();

  const existingAdmin = db.get("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (!existingAdmin) {
    const bcrypt = await import('bcryptjs');
    const hash = bcrypt.hashSync('Admin@12345', 10);
    db.run(
      `INSERT INTO users (email, password_hash, role, name, phone) VALUES (?, ?, ?, ?, ?)`,
      ['admin@uzhavarpay.in', hash, 'admin', 'Store Administrator', '+91 98000 00000']
    );
    console.log('[seed] Default admin created: admin@uzhavarpay.in / Admin@12345 (CHANGE ON FIRST LOGIN)');
  }

  const bcrypt = await import('bcryptjs');
  const shoppers = db.all('SELECT * FROM shoppers');
  for (const sp of shoppers) {
    const email = sp.name.toLowerCase().replace(' ', '.') + '@uzhavarpay.in';
    const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (!existing) {
      const hash = bcrypt.hashSync('Shopper123!', 10);
      const result = db.run(
        `INSERT INTO users (email, password_hash, role, name, phone) VALUES (?, ?, 'shopper', ?, ?)`,
        [email, hash, sp.name, sp.phone]
      );
      db.run('UPDATE shoppers SET user_id = ? WHERE id = ?', [result.lastInsertRowid, sp.id]);
      console.log('[seed] Shopper user created:', sp.name, '->', email);
    } else if (!sp.user_id) {
      db.run('UPDATE shoppers SET user_id = ? WHERE id = ?', [existing.id, sp.id]);
    }
  }

  saveDb();
}
