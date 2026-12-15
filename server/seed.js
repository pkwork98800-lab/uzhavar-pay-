// Uzhavar Pay — production seed
// Populates one store ("Uzhavar Pay") with exactly the 18 catalog items.
// Safe to re-run: deletes existing products for the store then re-inserts.
import { db } from './db.js';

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
  const upsertStore = db.prepare(`
    INSERT INTO stores (name, slug, tagline, address, hours, delivery_fee, min_basket, eta_min, eta_max, store_x, store_y, rating, reviews)
    VALUES (@name, @slug, @tagline, @address, @hours, @delivery_fee, @min_basket, @eta_min, @eta_max, @store_x, @store_y, @rating, @reviews)
    ON CONFLICT(slug) DO UPDATE SET
      name=excluded.name, tagline=excluded.tagline, address=excluded.address, hours=excluded.hours,
      delivery_fee=excluded.delivery_fee, min_basket=excluded.min_basket, eta_min=excluded.eta_min,
      eta_max=excluded.eta_max, store_x=excluded.store_x, store_y=excluded.store_y,
      rating=excluded.rating, reviews=excluded.reviews, updated_at=datetime('now')
  `);

  upsertStore.run(STORE);
  const storeRow = db.prepare('SELECT id FROM stores WHERE slug = ?').get(STORE.slug);
  const storeId = storeRow.id;

  // Upsert products idempotently for this store
  const upsertProduct = db.prepare(`
    INSERT INTO products (store_id, name, unit, price, stock, category, emoji, image_url)
    VALUES (@store_id, @name, @unit, @price, @stock, @category, @emoji, @image_url)
    ON CONFLICT(store_id, name) DO UPDATE SET
      unit=excluded.unit, price=excluded.price, stock=excluded.stock,
      category=excluded.category, emoji=excluded.emoji, image_url=excluded.image_url,
      updated_at=datetime('now')
  `);

  let i = 0;
  for (const [name, unit, price, emoji] of CATALOG) {
    i++;
    upsertProduct.run({
      store_id: storeId,
      name,
      unit,
      price: money(price),
      stock: 1,
      category: 'Fruits & Vegetables',
      emoji,
      image_url: null,
    });
  }

  // Settings
  const upsertSetting = db.prepare(`
    INSERT INTO settings (key, value, description) VALUES (@key, @value, @description)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=datetime('now')
  `);
  upsertSetting.run({ key: 'service_fee_pct', value: '5', description: 'Service fee percent of subtotal' });
  upsertSetting.run({ key: 'tax_pct', value: '8', description: 'Tax percent of subtotal' });
  upsertSetting.run({ key: 'free_delivery_threshold', value: '699', description: 'Free delivery over this subtotal' });
  upsertSetting.run({ key: 'peak_slot_surcharge', value: '20', description: 'Peak delivery slot surcharge (₹)' });

  console.log(`[seed] Store "${STORE.name}" with ${CATALOG.length} products seeded (store id ${storeId}).`);

  // Seed shoppers
  const upsertShopper = db.prepare(`
    INSERT INTO shoppers (name, phone, vehicle, rating, deliveries, status, online)
    VALUES (@name, @phone, @vehicle, @rating, @deliveries, 'approved', 0)
    ON CONFLICT(phone) DO UPDATE SET
      name=excluded.name, vehicle=excluded.vehicle, rating=excluded.rating, deliveries=excluded.deliveries,
      status=excluded.status, updated_at=datetime('now')
  `);
  for (const sp of SHOPPERS) {
    upsertShopper.run(sp);
  }
  console.log(`[seed] ${SHOPPERS.length} shoppers seeded.`);

  return storeId;
}

export async function seedUsers() {
  // Create default admin if none exists
  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!existingAdmin) {
    const bcrypt = await import('bcryptjs');
    const hash = bcrypt.hashSync('Admin@12345', 10);
    db.prepare(`INSERT INTO users (email, password_hash, role, name, phone) VALUES (?, ?, ?, ?, ?)`)
      .run('admin@uzhavarpay.in', hash, 'admin', 'Store Administrator', '+91 98000 00000');
    console.log('[seed] Default admin created: admin@uzhavarpay.in / Admin@12345 (CHANGE ON FIRST LOGIN)');
  }

  // Create user accounts for shoppers
  const bcrypt = await import('bcryptjs');
  const shoppers = db.prepare('SELECT * FROM shoppers').all();
  for (const sp of shoppers) {
    const email = sp.name.toLowerCase().replace(' ', '.') + '@uzhavarpay.in';
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (!existing) {
      const hash = bcrypt.hashSync('Shopper123!', 10);
      const result = db.prepare(`INSERT INTO users (email, password_hash, role, name, phone) VALUES (?, ?, 'shopper', ?, ?)`)
        .run(email, hash, sp.name, sp.phone);
      db.prepare('UPDATE shoppers SET user_id = ? WHERE id = ?').run(result.lastInsertRowid, sp.id);
      console.log('[seed] Shopper user created:', sp.name, '->', email);
    } else if (!sp.user_id) {
      db.prepare('UPDATE shoppers SET user_id = ? WHERE id = ?').run(existing.id, sp.id);
    }
  }
}
