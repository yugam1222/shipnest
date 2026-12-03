import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const tables = [
  'products', 'inbound', 'orders', 'returns', 'charges', 'invoices',
  'tickets', 'movements', 'audit', 'partners', 'leads', 'plans'
];

export const plans = [
  { id: 'starter', name: 'Starter', price: 299, features: 'Product catalogue, inventory, manual and CSV orders, basic tracking, standard support' },
  { id: 'growth', name: 'Growth', price: 699, features: 'Starter features, expanded exports and reports, low-stock alerts, priority onboarding' },
  { id: 'scale', name: 'Scale', price: 1499, features: 'Growth features, advanced analytics, team roles, priority support, contract-based allowances' },
  { id: 'payg', name: 'Pay-as-you-go', price: 0, features: 'Basic account access, usage-based fulfilment and applicable add-ons' }
];

export const orderStages = [
  'New', 'Confirmed', 'Picking', 'Packed', 'Label generated', 'Ready for pickup',
  'Shipped', 'Out for delivery', 'Delivered'
];

export const now = () => new Date().toISOString();
export const identifier = (prefix) => prefix + '-' + randomBytes(4).toString('hex').toUpperCase();
export const available = (product) => product.onHand - product.reserved - product.damaged - product.quarantined;
export const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

export function passwordHash(passphrase, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(passphrase, salt, 64).toString('hex');
}

export function passwordMatches(value, stored) {
  const candidate = passwordHash(value, stored.split(':')[0]);
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(stored));
}

export function openStore(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS sellers (id TEXT PRIMARY KEY, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, contact TEXT NOT NULL UNIQUE, password TEXT,
      role TEXT NOT NULL CHECK(role IN ('seller','admin','finance','support')),
      seller_id TEXT REFERENCES sellers(id), name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
  `);
  for (const table of tables) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS ${table} (
        id TEXT PRIMARY KEY, seller_id TEXT REFERENCES sellers(id), body TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS ${table}_seller ON ${table}(seller_id);
    `);
  }

  function list(table, sellerId) {
    if (table === 'sellers') {
      const rows = sellerId == null
        ? db.prepare('SELECT body FROM sellers ORDER BY rowid DESC').all()
        : db.prepare('SELECT body FROM sellers WHERE id=?').all(sellerId);
      return rows.map(row => JSON.parse(row.body));
    }
    if (!tables.includes(table)) throw new Error('Invalid entity');
    const rows = sellerId == null
      ? db.prepare(`SELECT body FROM ${table} ORDER BY rowid DESC`).all()
      : db.prepare(`SELECT body FROM ${table} WHERE seller_id=? ORDER BY rowid DESC`).all(sellerId);
    return rows.map(row => JSON.parse(row.body));
  }

  function get(table, id, sellerId) {
    if (table === 'sellers') {
      if (sellerId != null && sellerId !== id) return null;
      const row = db.prepare('SELECT body FROM sellers WHERE id=?').get(id);
      return row ? JSON.parse(row.body) : null;
    }
    if (!tables.includes(table)) throw new Error('Invalid entity');
    const row = sellerId == null
      ? db.prepare(`SELECT body FROM ${table} WHERE id=?`).get(id)
      : db.prepare(`SELECT body FROM ${table} WHERE id=? AND seller_id=?`).get(id, sellerId);
    return row ? JSON.parse(row.body) : null;
  }

  function put(table, record) {
    const body = JSON.stringify(record);
    if (table === 'sellers') {
      db.prepare('INSERT INTO sellers VALUES (?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body').run(record.id, body);
      return record;
    }
    if (!tables.includes(table)) throw new Error('Invalid entity');
    db.prepare(`INSERT INTO ${table} VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body`)
      .run(record.id, record.sellerId ?? null, body);
    return record;
  }

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return { db, list, get, put, transaction };
}

export function seed(store) {
  if (store.get('sellers', 'SEL-STUDIO')) return;
  const { db, put, transaction } = store;
  const relative = (days, hour = 10) => {
    const day = new Date();
    day.setUTCDate(day.getUTCDate() + days);
    day.setUTCHours(hour, 0, 0, 0);
    return day.toISOString();
  };

  transaction(() => {
    const sampleA = {
      id: 'SEL-STUDIO', brand: 'Sunday Supply', name: 'Riya Mehta', legalName: 'Sunday Supply',
      email: 'riya@sunday.example', phone: '9000000001', city: 'Delhi', pin: '110024',
      address: 'Sample return address, Delhi', category: 'Home & lifestyle', volume: 20, skuCount: 4,
      productType: 'Candles and textiles', status: 'Approved / active', plan: 'growth', packaging: 'Standard',
      subscription: 'Trial / pilot', trialStart: relative(-5), created: relative(-5)
    };
    const sampleB = {
      id: 'SEL-PAPER', brand: 'Paper Field', name: 'Avi Rao', email: 'avi@paper.example',
      city: 'Noida', pin: '201301', category: 'Stationery', status: 'Approved / active',
      plan: 'starter', subscription: 'Trial / pilot', trialStart: relative(-3), created: relative(-3)
    };
    put('sellers', sampleA);
    put('sellers', sampleB);
    put('sellers', { id: 'SEL-LOOM', brand: 'Little Loom', name: 'Kabir Anand', city: 'Gurugram', pin: '122001', category: 'Textiles', status: 'Pending review', plan: 'starter', volume: 14, skuCount: 5, created: relative(-1) });

    const addUser = db.prepare('INSERT INTO users VALUES (?,?,?,?,?,?)');
    addUser.run('demo-seller', 'riya@sunday.example', null, 'seller', sampleA.id, 'Riya Mehta');
    addUser.run('demo-other', 'avi@paper.example', null, 'seller', sampleB.id, 'Avi Rao');
    addUser.run('demo-admin', 'ops@shipnest.example', null, 'admin', null, 'ShipNest Operations');

    const catalog = [
      ['SKU-AMBER', 'AMBER-01', 'Amber Jar Candle', 72, 12, 1, 0, 12, 'A-04', 450],
      ['SKU-TOTE', 'TOTE-NAT', 'Everyday Canvas Tote', 8, 2, 0, 0, 10, 'B-02', 549],
      ['SKU-MIST', 'MIST-02', 'Cedar Room Mist', 94, 22, 0, 2, 15, 'A-08', 399],
      ['SKU-LINEN', 'LINEN-SET', 'Linen Napkin Set', 210, 0, 0, 0, 25, 'C-12', 649]
    ];
    for (const [id, sku, name, onHand, reserved, damaged, quarantined, threshold, bin, value] of catalog) {
      put('products', { id, sellerId: sampleA.id, sku, name, category: 'Home & lifestyle', onHand, reserved, damaged, quarantined, returned: 0, threshold, bin, facility: 'Demo NCR hub', weight: 350, dimensions: '14 × 10 × 8 cm', value, fragile: id !== 'SKU-TOTE', created: relative(-5) });
      put('movements', { id: identifier('MOV'), sellerId: sampleA.id, productId: id, sku, quantity: onHand, type: 'Opening balance', reason: 'Illustrative starting stock', facility: 'Demo NCR hub', bin, actor: 'Sample operations', created: relative(-5) });
    }
    put('products', { id: 'SKU-NOTE', sellerId: sampleB.id, sku: 'NOTE-A5', name: 'Field Notebook', category: 'Stationery', onHand: 32, reserved: 0, damaged: 0, quarantined: 0, returned: 0, threshold: 8, bin: 'D-04', facility: 'Demo NCR hub', weight: 180, value: 325, created: relative(-3) });

    const orders = [
      ['SN-1043', 'Aarav S.', 'Noida', 'New', 'SKU-TOTE', 1, 0],
      ['SN-1042', 'Ananya M.', 'Delhi', 'Confirmed', 'SKU-AMBER', 12, 0],
      ['SN-1041', 'Dev K.', 'Gurugram', 'Picking', 'SKU-MIST', 22, 0],
      ['SN-1040', 'Meera J.', 'Delhi', 'Packed', 'SKU-TOTE', 2, -1],
      ['SN-1039', 'Ishaan R.', 'Noida', 'Out for delivery', 'SKU-LINEN', 1, -1],
      ['SN-1038', 'Diya B.', 'Delhi', 'Delivered', 'SKU-AMBER', 1, -2],
      ['SN-1037', 'Naina P.', 'Gurugram', 'Delivered', 'SKU-MIST', 1, -2],
      ['SN-1036', 'Arjun K.', 'Delhi', 'Delivered', 'SKU-LINEN', 2, -3],
      ['SN-1035', 'Tara S.', 'Noida', 'Shipped', 'SKU-LINEN', 1, -4],
      ['SN-1034', 'Maya C.', 'Delhi', 'Delivered', 'SKU-TOTE', 1, -5]
    ];
    for (const [id, recipient, city, status, productId, quantity, day] of orders.toReversed()) {
      const product = store.get('products', productId, sampleA.id);
      const index = orderStages.indexOf(status);
      const timeline = orderStages.slice(0, index + 1).map((stage, step) => ({
        status: stage, created: relative(day, 1 + step), actor: step ? 'Sample operations' : 'Riya Mehta'
      }));
      put('orders', {
        id, sellerId: sampleA.id, external: 'SS-' + id.slice(3), recipient,
        city, state: city === 'Delhi' ? 'Delhi' : city === 'Noida' ? 'Uttar Pradesh' : 'Haryana',
        pin: city === 'Delhi' ? '110024' : city === 'Noida' ? '201301' : '122001',
        phone: '9000000000', address: 'Sample delivery address', payment: 'Prepaid', status,
        lines: [{ productId, sku: product.sku, name: product.name, quantity, value: product.value }],
        charges: { fulfilment: 49, packaging: 14, courier: 72, special: 0, cod: 0, tax: 0 },
        packaging: 'Standard', weight: 500, created: relative(day, 1), timeline, reserved: index > 0 && index < 6,
        ...(index >= 6 ? {
          courier: 'Demo Courier', awb: 'DEMO' + id.slice(3), trackingUrl: '',
          shippedAt: relative(day, 7), handover: 'DEMO-MANIFEST', offerApplied: true
        } : {})
      });
      if (index >= 6) {
        for (const [type, amount] of [['Fulfilment', 49], ['Pilot fulfilment credit', -49], ['Packaging', 14], ['Courier', 72]]) {
          put('charges', { id: identifier('CHG'), sellerId: sampleA.id, reference: id, type, amount, created: relative(day, 7) });
        }
      }
    }
    put('inbound', { id: 'INB-028', sellerId: sampleA.id, productId: 'SKU-AMBER', sku: 'AMBER-01', expected: 24, received: 22, damaged: 0, date: relative(-1).slice(0, 10), status: 'Discrepancy', method: 'Seller drop-off', bin: 'A-04', notes: 'Two units short on receiving. Awaiting seller acknowledgement.', created: relative(-2), receivedAt: relative(-1) });
    put('inbound', { id: 'INB-029', sellerId: sampleA.id, productId: 'SKU-TOTE', sku: 'TOTE-NAT', expected: 24, date: relative(1).slice(0, 10), status: 'Expected', method: 'Seller drop-off', created: relative(0, 1) });
    put('returns', { id: 'RET-018', sellerId: sampleA.id, orderId: 'SN-1037', productId: 'SKU-MIST', sku: 'MIST-02', quantity: 1, reason: 'Changed mind', status: 'Inspection pending', created: relative(-1), timeline: [{ status: 'Requested', created: relative(-1), actor: 'Riya Mehta' }, { status: 'Inspection pending', created: relative(0, 1), actor: 'Sample operations' }] });
    put('tickets', { id: 'SUP-016', sellerId: sampleA.id, subject: 'Branded packaging enquiry', message: 'Can I include a thank-you card in future shipments?', status: 'Open', replies: [], created: relative(-2) });
    put('audit', { id: identifier('AUD'), sellerId: sampleA.id, actor: 'Sample operations', action: 'Inbound discrepancy recorded', reference: 'INB-028', detail: 'Expected 24, counted 22.', created: relative(-1) });
    for (const plan of plans) put('plans', plan);
    put('plans', { id: 'rates', fulfilmentMin: 45, fulfilmentMax: 59 });
  });
}
