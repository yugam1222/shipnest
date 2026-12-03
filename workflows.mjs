import { available, fail, identifier, now, orderStages } from './store.mjs';

export function clean(value, max = 250) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function required(value, label, max) {
  const result = clean(value, max);
  if (!result) fail(label + ' is required.');
  return result;
}

function number(value, label, min = 0, max = 1_000_000, whole = false) {
  const result = Number(value);
  if (value == null || value === '' || typeof value === 'boolean' || !Number.isFinite(result) || result < min || result > max || (whole && !Number.isInteger(result))) {
    fail(label + ' must be ' + (whole ? 'a whole number' : 'a number') + ' from ' + min + ' to ' + max + '.');
  }
  return result;
}

function quantity(value, label, min = 0) {
  return number(value, label, min, 100000, true);
}

function choice(value, options, label) {
  if (!options.includes(value)) fail('Select a valid ' + label + '.');
  return value;
}

function pin(value) {
  if (!/^\d{6}$/.test(String(value))) fail('Enter a six-digit PIN code.');
  return String(value);
}

export function contact(value) {
  const input = required(value, 'Email or phone', 254).toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) return input;
  const digits = input.replace(/[\s()+-]/g, '');
  if (/^(?:91)?[6-9]\d{9}$/.test(digits)) return digits.slice(-10);
  fail('Enter a valid email or Indian mobile number.');
}

function oneEmail(value) {
  const input = contact(value);
  if (!input.includes('@')) fail('Enter a valid email address.');
  return input;
}

function httpUrl(value) {
  const input = clean(value, 500);
  if (!input) return '';
  let parsed;
  try { parsed = new URL(input); } catch { fail('Enter a full link beginning with https:// or http://.'); }
  if (!['https:', 'http:'].includes(parsed.protocol)) fail('Use an HTTP or HTTPS link.');
  return parsed.href;
}

function dateValue(value, label) {
  const date = required(value, label);
  const parsed = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    fail('Enter a valid ' + label.toLowerCase() + '.');
  }
  return date;
}

function chargesFor(data, rates) {
  return {
    fulfilment: Math.round((rates.fulfilmentMin + rates.fulfilmentMax) / 2),
    packaging: number(data.packagingFee ?? 0, 'Packaging fee'),
    courier: number(data.courierFee ?? 0, 'Courier fee'),
    special: number(data.specialFee ?? 0, 'Special handling fee'),
    cod: number(data.codFee ?? 0, 'COD fee'),
    tax: number(data.tax ?? 0, 'Tax')
  };
}

function csvRows(source) {
  const input = String(source ?? '').replace(/^\uFEFF/, '');
  if (!input.trim() || input.length > 200000) fail('Select a CSV file under 200 KB.');
  const rows = [];
  let row = [], field = '', quoted = false, endedQuote = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { quoted = false; endedQuote = true; }
      else field += c;
    } else if (c === '"' && field === '' && !endedQuote) {
      quoted = true;
    } else if (c === ',' || c === '\n' || c === '\r') {
      row.push(field.trim());
      field = '';
      endedQuote = false;
      if (c !== ',') {
        rows.push(row);
        row = [];
        if (c === '\r' && input[i + 1] === '\n') i++;
      }
    } else {
      if (endedQuote || c === '"') fail('The CSV contains a malformed quoted field.');
      field += c;
    }
  }
  if (quoted) fail('The CSV contains an unclosed quoted field.');
  if (field || row.length) rows.push([...row, field.trim()]);
  if (rows.length > 201) fail('For this demo, upload at most 200 rows at once.');
  if (rows.length < 2) fail('Add at least one data row below the CSV header.');
  return rows;
}

export function workspace(store, user) {
  const { list, get } = store;
  const scope = user.role === 'seller' ? user.seller_id : undefined;
  const result = { user: { id: user.id, name: user.name, role: user.role }, plans: list('plans') };
  if (scope) {
    result.seller = get('sellers', scope);
    for (const table of ['products', 'inbound', 'orders', 'returns', 'charges', 'invoices', 'tickets', 'movements']) result[table] = list(table, scope);
  } else if (user.role === 'admin') {
    for (const table of ['sellers', 'products', 'inbound', 'orders', 'returns', 'charges', 'invoices', 'tickets', 'movements', 'audit', 'partners']) result[table] = list(table);
  } else if (user.role === 'finance') {
    for (const table of ['sellers', 'charges', 'invoices']) result[table] = list(table);
  } else if (user.role === 'support') {
    result.tickets = list('tickets');
  }
  return result;
}

export function runAction(store, user, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Provide action details.');
  const { get, list, put, transaction, db } = store;
  const admin = user.role === 'admin';
  const sellerId = user.seller_id;
  const actor = user.name;

  const actorSeller = (active = false) => {
    if (user.role !== 'seller') fail('Switch to the seller workspace to do this.', 403);
    const record = get('sellers', sellerId);
    if (active && record.status !== 'Approved / active') fail('ShipNest must approve this account first.', 403);
    return record;
  };
  const operations = () => {
    if (!admin) fail('This action requires Operations access.', 403);
  };
  const record = (table, id) => {
    const result = get(table, clean(id), admin || user.role === 'finance' || user.role === 'support' ? undefined : sellerId);
    if (!result) fail('Record not found in this workspace.', 404);
    return result;
  };
  const audit = (owner, action, reference, detail = '') =>
    put('audit', { id: identifier('AUD'), sellerId: owner, actor, action, reference, detail, created: now() });
  const movement = (product, delta, type, reason) =>
    put('movements', { id: identifier('MOV'), sellerId: product.sellerId, productId: product.id, sku: product.sku,
      quantity: delta, type, reason, created: now(), actor, facility: product.facility, bin: product.bin });
  const addCharge = (owner, reference, type, amount) => {
    if (amount) put('charges', { id: identifier('CHG'), sellerId: owner, reference, type, amount, created: now() });
  };
  const advance = (order, status, note = '') => {
    order.status = status;
    order.timeline.push({ status, actor, note, created: now() });
    put('orders', order);
    audit(order.sellerId, status, order.id, note);
    return order;
  };
  const returnAdvance = (item, status, note = '') => {
    item.status = status;
    item.timeline.push({ status, actor, note, created: now() });
    put('returns', item);
    audit(item.sellerId, 'Return · ' + status, item.id, note);
    return item;
  };
  const productBySku = (sku) => list('products', sellerId).find(product => product.sku === clean(sku, 60).toUpperCase());

  function saveProduct(data) {
    actorSeller();
    const original = data.id ? record('products', data.id) : null;
    const name = required(data.name, 'Product name');
    const sku = original ? original.sku : required(data.sku, 'SKU', 60).toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku)) fail('Use letters, numbers, dots, underscores or hyphens for the SKU.');
    if (!original && productBySku(sku)) fail('This SKU already exists in your catalogue.');
    const onHand = original ? original.onHand : quantity(data.opening ?? 0, 'Opening stock');
    const product = put('products', {
      ...original,
      id: original?.id || identifier('SKU'), sellerId, sku, name, category: clean(data.category),
      image: httpUrl(data.image), weight: number(data.weight ?? 0, 'Weight'), dimensions: clean(data.dimensions),
      value: number(data.value ?? 0, 'Declared value'), fragile: data.fragile === true || data.fragile === 'true',
      onHand, reserved: original?.reserved ?? 0, damaged: original?.damaged ?? 0,
      quarantined: original?.quarantined ?? 0, returned: original?.returned ?? 0,
      threshold: quantity(data.threshold ?? 0, 'Low-stock threshold'), bin: original?.bin || 'Unassigned',
      facility: original?.facility || 'Demo NCR hub', created: original?.created || now()
    });
    if (!original && onHand) movement(product, onHand, 'Opening balance', 'Opening stock entered by seller');
    audit(sellerId, original ? 'Product updated' : 'Product created', product.sku, name);
    return product;
  }

  function createOrder(data) {
    actorSeller(true);
    const external = clean(data.external, 100);
    if (external && list('orders', sellerId).some(order => order.external.toLowerCase() === external.toLowerCase())) {
      fail('External order ID ' + external + ' already exists.');
    }
    if (!Array.isArray(data.lines) || !data.lines.length || data.lines.length > 40) fail('Add between one and 40 order lines.');
    const used = new Set();
    const lines = data.lines.map(line => {
      const product = line.productId ? get('products', clean(line.productId), sellerId) : productBySku(line.sku);
      if (!product) fail('Unknown SKU. Choose a product from your catalogue.');
      if (used.has(product.id)) fail('Combine duplicate SKUs into one order line.');
      used.add(product.id);
      return { productId: product.id, name: product.name, sku: product.sku, quantity: quantity(line.quantity, 'Order quantity', 1),
        value: number(line.value ?? product.value ?? 0, 'Declared value'), notes: clean(line.notes, 500) };
    });
    const created = now();
    const order = put('orders', {
      id: identifier('SN'), sellerId, external, recipient: required(data.recipient, 'Recipient'),
      phone: required(data.phone, 'Recipient phone', 25), address: required(data.address, 'Delivery address', 500),
      city: required(data.city, 'City'), state: required(data.state, 'State'), pin: pin(data.pin),
      instructions: clean(data.instructions, 500), payment: choice(data.payment || 'Prepaid', ['Prepaid', 'COD requested'], 'payment type'),
      status: 'New', lines, created, timeline: [{ status: 'New', actor, created }], reserved: false,
      charges: chargesFor(data, get('plans', 'rates'))
    });
    audit(sellerId, 'Order created', order.id);
    return order;
  }

  function release(order) {
    if (!order.reserved) return;
    for (const line of order.lines) {
      const product = get('products', line.productId, order.sellerId);
      product.reserved -= line.quantity;
      put('products', product);
      movement(product, line.quantity, 'Reservation released', order.id);
    }
    order.reserved = false;
  }

  const actions = {
    profile() {
      const seller = actorSeller();
      const plan = choice(input.plan, ['starter', 'growth', 'scale', 'payg'], 'plan');
      const newProfile = seller.status !== 'Approved / active';
      if (newProfile && input.agree !== true) fail('Acknowledge the pilot terms, privacy and provisional pricing.');
      const email = oneEmail(input.email);
      const phone = contact(input.phone);
      if (phone.includes('@')) fail('Enter an Indian mobile number for the business phone.');
      const next = put('sellers', {
        ...seller, brand: required(input.brand, 'Brand name'), legalName: clean(input.legalName),
        name: required(input.name, 'Contact name'), email, phone, category: required(input.category, 'Business category'),
        link: httpUrl(input.link), address: required(input.address, 'Pickup / return address', 500),
        city: required(input.city, 'City'), pin: pin(input.pin), volume: quantity(input.volume, 'Orders per day'),
        skuCount: quantity(input.skuCount, 'SKU count'), productType: required(input.productType, 'Product type'),
        packaging: choice(input.packaging, ['Standard', 'Branded'], 'packaging preference'),
        special: clean(input.special), expectedStock: quantity(input.expectedStock ?? 0, 'Expected inbound stock'),
        preferred: choice(input.preferred, ['Email', 'Phone'], 'contact method'), plan,
        notifications: input.notifications === true, status: newProfile ? 'Pending review' : seller.status,
        accepted: newProfile ? now() : seller.accepted
      });
      audit(sellerId, newProfile ? 'Seller profile submitted' : 'Seller profile updated', sellerId);
      return next;
    },
    reviewSeller() {
      operations();
      const seller = record('sellers', input.id);
      const status = choice(input.status, ['Approved / active', 'Rejected', 'Action required', 'Suspended'], 'review decision');
      if (status === 'Approved / active' && ['Draft', 'OTP verified'].includes(seller.status)) fail('The seller must submit their profile first.');
      const reason = required(input.reason, 'Review reason');
      seller.status = status;
      seller.review = { reason, actor, created: now() };
      if (status === 'Approved / active' && !seller.trialStart) {
        seller.subscription = 'Trial / pilot';
        seller.trialStart = now();
      }
      audit(seller.id, status, seller.id, reason);
      return put('sellers', seller);
    },
    product() { return saveProduct(input); },
    notice() {
      actorSeller(true);
      const product = record('products', input.productId);
      const item = put('inbound', {
        id: identifier('INB'), sellerId, productId: product.id, sku: product.sku,
        expected: quantity(input.expected, 'Expected quantity', 1), date: dateValue(input.date, 'Expected arrival date'),
        method: 'Seller drop-off', status: 'Expected', notes: clean(input.notes, 500), created: now()
      });
      audit(sellerId, 'Inbound notice created', item.id);
      return item;
    },
    receive() {
      operations();
      const item = record('inbound', input.id);
      if (item.status !== 'Expected') fail('This inbound shipment has already been counted.');
      item.received = quantity(input.received, 'Counted quantity');
      item.damaged = quantity(input.damaged ?? 0, 'Damaged quantity', 0);
      if (item.damaged > item.received) fail('Damaged quantity cannot exceed the counted quantity.');
      item.bin = required(input.bin, 'Bin location', 50);
      item.receivingNote = clean(input.notes, 500);
      item.evidence = httpUrl(input.evidence);
      item.receivedAt = now();
      item.status = item.received === item.expected && item.damaged === 0 ? 'Received' : 'Discrepancy';
      if (item.status === 'Received') {
        const product = get('products', item.productId, item.sellerId);
        product.bin = item.bin;
        product.onHand += item.received;
        put('products', product);
        movement(product, item.received, 'Inbound receipt', item.id);
      }
      audit(item.sellerId, 'Inbound · ' + item.status, item.id, 'Expected ' + item.expected + ', counted ' + item.received + ', damaged ' + item.damaged + '.');
      return put('inbound', item);
    },
    acknowledge() {
      actorSeller();
      const item = record('inbound', input.id);
      if (item.status !== 'Discrepancy' || item.acknowledged) fail('There is no unresolved discrepancy to acknowledge.');
      item.acknowledged = { actor, created: now(), note: clean(input.notes) };
      audit(sellerId, 'Inbound discrepancy acknowledged', item.id, item.acknowledged.note);
      return put('inbound', item);
    },
    resolveInbound() {
      operations();
      const item = record('inbound', input.id);
      if (item.status !== 'Discrepancy' || !item.acknowledged) fail('Wait for the seller to acknowledge the discrepancy.');
      const reason = required(input.reason, 'Resolution reason');
      const product = get('products', item.productId, item.sellerId);
      product.bin = item.bin || product.bin;
      product.onHand += item.received;
      product.damaged += item.damaged;
      put('products', product);
      item.status = 'Received · reconciled';
      item.resolution = reason;
      movement(product, item.received, 'Verified inbound receipt', item.id + ' · ' + reason);
      audit(item.sellerId, 'Inbound discrepancy resolved', item.id, reason);
      return put('inbound', item);
    },
    adjustStock() {
      operations();
      const product = record('products', input.id);
      const delta = number(input.delta, 'Adjustment', -100000, 100000, true);
      const reason = required(input.reason, 'Adjustment reason');
      if (!delta) fail('Enter a non-zero adjustment.');
      if (available(product) + delta < 0) fail('This adjustment would consume reserved, damaged or quarantined stock.');
      product.onHand += delta;
      put('products', product);
      movement(product, delta, 'Stock adjustment', reason);
      audit(product.sellerId, 'Stock adjusted', product.sku, reason);
      return product;
    },
    order() { return createOrder(input); },
    importCsv() {
      actorSeller(input.kind === 'orders');
      const kind = choice(input.kind, ['orders', 'products'], 'CSV type');
      const [header, ...rows] = csvRows(input.csv);
      const requiredHeaders = kind === 'orders'
        ? ['external', 'recipient', 'phone', 'address', 'city', 'state', 'pin', 'sku', 'quantity']
        : ['name', 'sku', 'opening'];
      if (new Set(header).size !== header.length || requiredHeaders.some(field => !header.includes(field))) {
        fail('Use the CSV template. Required columns: ' + requiredHeaders.join(', ') + '.');
      }
      let imported = 0;
      const errors = [];
      for (const [index, row] of rows.entries()) {
        if (!row.some(Boolean)) continue;
        db.exec('SAVEPOINT import_row');
        try {
          if (row.length !== header.length) fail('Column count does not match the header.');
          const data = Object.fromEntries(header.map((key, position) => [key, row[position]]));
          if (kind === 'orders') createOrder({ ...data, lines: [{ sku: data.sku, quantity: data.quantity }] });
          else saveProduct({ ...data, id: undefined });
          imported++;
        } catch (error) {
          db.exec('ROLLBACK TO import_row');
          if (!error.status) throw error;
          errors.push({ row: index + 2, message: error.message });
        } finally {
          db.exec('RELEASE import_row');
        }
      }
      return { imported, errors };
    },
    orderStep() {
      operations();
      const order = record('orders', input.id);
      const step = input.step;
      const next = orderStages[orderStages.indexOf(order.status) + 1];
      if (step !== next || orderStages.indexOf(order.status) < 0) fail('That status change is unavailable for this order.');
      if (step === 'Confirmed') {
        for (const line of order.lines) {
          const product = get('products', line.productId, order.sellerId);
          if (available(product) < line.quantity) fail('Insufficient available stock for ' + line.sku + '.');
          product.reserved += line.quantity;
          put('products', product);
          movement(product, -line.quantity, 'Order reservation', order.id);
        }
        order.reserved = true;
      }
      if (step === 'Picking') order.assignee = clean(input.assignee) || actor;
      if (step === 'Packed') {
        if (!Array.isArray(input.picked) || input.picked.length !== order.lines.length ||
          order.lines.some((line, i) => Number(input.picked[i]) !== line.quantity)) {
          order.exception = { reason: 'Picked quantities do not match the order.', previous: order.status, created: now() };
          return advance(order, 'Exception', order.exception.reason);
        }
        order.packaging = choice(input.packaging, ['Standard', 'Branded'], 'packaging type');
        order.weight = number(input.weight, 'Parcel weight (g)', 1, 100000);
        order.dimensions = required(input.dimensions, 'Parcel dimensions');
        order.charges = chargesFor(input, get('plans', 'rates'));
      }
      if (step === 'Label generated') {
        order.courier = required(input.courier, 'Courier');
        order.awb = required(input.awb, 'Tracking / AWB number');
        order.trackingUrl = httpUrl(input.trackingUrl);
        order.bookedAt = now();
      }
      if (step === 'Ready for pickup') order.pickupDate = dateValue(input.pickupDate, 'Pickup date');
      if (step === 'Shipped') {
        order.handover = required(input.handover, 'Handover / manifest reference');
        if (input.confirmed !== true) fail('Confirm that the courier has accepted the parcel.');
        if (!order.reserved) fail('The order has no active stock reservation.');
        for (const line of order.lines) {
          const product = get('products', line.productId, order.sellerId);
          product.onHand -= line.quantity;
          product.reserved -= line.quantity;
          put('products', product);
          movement(product, -line.quantity, 'Courier handover', order.id);
        }
        order.shippedAt = now();
        order.reserved = false;
        order.offerApplied = list('orders', order.sellerId).filter(existing => existing.offerApplied).length < 20;
        for (const [key, type] of [['fulfilment', 'Fulfilment'], ['packaging', 'Packaging'], ['courier', 'Courier'], ['special', 'Special handling'], ['cod', 'COD'], ['tax', 'Tax']]) {
          addCharge(order.sellerId, order.id, type, order.charges[key]);
        }
        if (order.offerApplied) addCharge(order.sellerId, order.id, 'Pilot fulfilment credit', -order.charges.fulfilment);
      }
      return advance(order, step, clean(input.notes));
    },
    orderException() {
      operations();
      const order = record('orders', input.id);
      if (['Cancelled', 'Delivered', 'Returned', 'Exception'].includes(order.status)) fail('This order cannot be flagged now.');
      const reason = required(input.reason, 'Exception reason');
      order.exception = { reason, previous: order.status, created: now() };
      return advance(order, 'Exception', reason);
    },
    resolveOrder() {
      operations();
      const order = record('orders', input.id);
      if (order.status !== 'Exception') fail('The order has no open exception.');
      const reason = required(input.reason, 'Resolution / action');
      const next = order.exception.previous;
      order.exception = null;
      return advance(order, next, reason);
    },
    cancelOrder() {
      if (!admin) actorSeller();
      const order = record('orders', input.id);
      if (order.shippedAt) fail('This parcel was handed to a courier. Use the return / RTO workflow.');
      if (order.status === 'Cancelled') fail('This order has already been cancelled.');
      const reason = required(input.reason, 'Cancellation reason');
      release(order);
      return advance(order, 'Cancelled', reason);
    },
    returnRequest() {
      if (!admin) actorSeller();
      const order = record('orders', input.orderId);
      if (!order.shippedAt) fail('Returns can only be created after courier handover.');
      const line = order.lines.find(item => item.productId === input.productId);
      if (!line) fail('Choose a SKU from this order.');
      const count = quantity(input.quantity, 'Return quantity', 1);
      const previous = list('returns', order.sellerId).filter(item => item.orderId === order.id && item.productId === line.productId);
      if (count + previous.reduce((total, item) => total + item.quantity, 0) > line.quantity) fail('Return quantity exceeds the quantity originally shipped.');
      const item = { id: identifier('RET'), sellerId: order.sellerId, orderId: order.id, productId: line.productId,
        sku: line.sku, quantity: count, reason: required(input.reason, 'Return reason'), kind: input.kind === 'RTO' ? 'RTO' : 'Return',
        tracking: clean(input.tracking), created: now(), timeline: [] };
      return returnAdvance(item, 'Requested', item.reason);
    },
    inspectReturn() {
      operations();
      const item = record('returns', input.id);
      if (input.step === 'In transit' && item.status === 'Requested') return returnAdvance(item, 'In transit', clean(input.notes));
      if (input.step === 'Received at hub' && ['Requested', 'In transit'].includes(item.status)) return returnAdvance(item, 'Received at hub', clean(input.notes));
      if (input.step === 'Inspection pending' && item.status === 'Received at hub') return returnAdvance(item, 'Inspection pending', clean(input.notes));
      if (input.step !== 'Inspected' || item.status !== 'Inspection pending') fail('Receive the return before recording an inspection.');
      item.condition = choice(input.condition, ['Resellable', 'Damaged', 'Missing parts', 'Wrong item', 'Quarantine'], 'inspection condition');
      item.notes = clean(input.notes, 600);
      item.evidence = httpUrl(input.evidence);
      item.fees = { handling: number(input.handling ?? 0, 'Return handling'), reverse: number(input.reverse ?? 0, 'Reverse courier'), packaging: number(input.packagingFee ?? 0, 'Return packaging') };
      return returnAdvance(item, 'Awaiting seller decision', item.condition + (item.notes ? ' · ' + item.notes : ''));
    },
    returnDecision() {
      actorSeller();
      const item = record('returns', input.id);
      if (item.status !== 'Awaiting seller decision') fail('Wait for Operations to complete the inspection.');
      item.decision = choice(input.decision, ['Restock', 'Hold', 'Redispatch'], 'return decision');
      if (item.condition !== 'Resellable' && item.decision !== 'Hold') fail('Only resellable items may be restocked or redispatched.');
      return returnAdvance(item, 'Decision submitted', item.decision);
    },
    closeReturn() {
      operations();
      const item = record('returns', input.id);
      if (item.status !== 'Decision submitted') fail('The seller must submit a decision first.');
      const product = get('products', item.productId, item.sellerId);
      product.returned += item.quantity;
      if (item.decision === 'Restock' || item.decision === 'Hold') {
        product.onHand += item.quantity;
        if (item.decision === 'Hold') {
          if (item.condition === 'Damaged') product.damaged += item.quantity;
          else product.quarantined += item.quantity;
        }
        movement(product, item.quantity, item.decision === 'Restock' ? 'Return restocked' : 'Return held', item.id);
      }
      put('products', product);
      for (const [key, type] of [['handling', 'Return handling'], ['reverse', 'Reverse courier'], ['packaging', 'Return packaging']]) {
        addCharge(item.sellerId, item.id, type, item.fees[key]);
      }
      if (item.decision === 'Redispatch') {
        item.redispatchReference = required(input.redispatchReference, 'Redispatch reference');
      }
      const order = get('orders', item.orderId, item.sellerId);
      const completed = list('returns', item.sellerId).filter(entry => entry.orderId === order.id && entry.status === 'Closed');
      if (order.lines.every(line => [item, ...completed].filter(entry => entry.productId === line.productId && entry.decision !== 'Redispatch').reduce((total, entry) => total + entry.quantity, 0) >= line.quantity)) {
        advance(order, 'Returned', item.id);
      }
      return returnAdvance(item, 'Closed', item.decision);
    },
    selectPlan() {
      const seller = actorSeller();
      const plan = choice(input.plan, ['starter', 'growth', 'scale', 'payg'], 'plan');
      if (seller.subscription === 'Active') seller.requestedPlan = plan;
      else seller.plan = plan;
      audit(sellerId, 'Plan selected', sellerId, plan);
      return put('sellers', seller);
    },
    changePricing() {
      operations();
      const planId = choice(input.id, ['starter', 'growth', 'scale', 'rates'], 'pricing item');
      const plan = get('plans', planId);
      if (planId === 'rates') {
        plan.fulfilmentMin = number(input.min, 'Minimum fulfilment fee');
        plan.fulfilmentMax = number(input.max, 'Maximum fulfilment fee', plan.fulfilmentMin);
      } else plan.price = number(input.price, 'Monthly price');
      audit(null, 'Provisional pricing updated', planId);
      return put('plans', plan);
    },
    addCharge() {
      operations();
      const seller = record('sellers', input.sellerId);
      const type = choice(input.type, ['Subscription', 'Storage', 'Packaging', 'Courier', 'Return handling', 'Reverse courier', 'Special handling', 'Tax', 'Credit', 'Adjustment'], 'charge type');
      const reason = required(input.reason, 'Charge reason / reference');
      const amount = number(input.amount, 'Amount', type === 'Credit' || type === 'Adjustment' ? -1000000 : 0);
      if (!amount || (type === 'Credit' && amount > 0)) fail('Enter a non-zero amount and use a negative amount for a credit.');
      addCharge(seller.id, reason, type, amount);
      audit(seller.id, 'Charge recorded', type, reason);
      return { amount };
    },
    invoice() {
      if (!admin) actorSeller();
      const owner = admin ? record('sellers', input.sellerId) : record('sellers', sellerId);
      const period = required(input.period, 'Billing period');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) fail('Choose a billing month.');
      const invoiced = new Set(list('invoices', owner.id).flatMap(invoice => invoice.lines.map(line => line.id)));
      const month = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Kolkata' });
      const lines = list('charges', owner.id).filter(line => month.format(new Date(line.created)) === period && !invoiced.has(line.id));
      if (!lines.length) fail('There are no uninvoiced charges in that month.');
      const due = new Date();
      due.setUTCDate(due.getUTCDate() + 14);
      const invoice = put('invoices', {
        id: identifier('INV'), sellerId: owner.id, seller: owner.brand, billingName: owner.legalName || owner.brand,
        address: owner.address, email: owner.email, period, created: now(), due: due.toISOString().slice(0, 10),
        status: 'Unpaid', lines, total: lines.reduce((sum, line) => sum + line.amount, 0)
      });
      audit(owner.id, 'Invoice generated', invoice.id);
      return invoice;
    },
    ticket() {
      actorSeller();
      const item = { id: identifier('SUP'), sellerId, subject: required(input.subject, 'Subject'),
        message: required(input.message, 'Message', 2000), evidence: httpUrl(input.evidence), created: now(), status: 'Open', replies: [] };
      audit(sellerId, 'Support ticket created', item.id);
      return put('tickets', item);
    },
    reply() {
      if (!admin && user.role !== 'support') actorSeller();
      const item = record('tickets', input.id);
      if (item.status === 'Closed') fail('This ticket is closed.');
      item.replies.push({ actor, message: required(input.message, 'Reply', 2000), created: now() });
      if ((admin || user.role === 'support') && input.close === true) item.status = 'Closed';
      audit(item.sellerId, 'Support reply', item.id);
      return put('tickets', item);
    },
    partner() {
      operations();
      const existing = input.id ? record('partners', input.id) : {};
      const item = { ...existing, id: existing.id || identifier('PTR'), name: required(input.name, 'Partner label'),
        type: choice(input.type, ['Warehouse', 'Courier'], 'partner type'), area: required(input.area, 'Service area'),
        capacity: clean(input.capacity), rate: clean(input.rate), service: clean(input.service), notes: clean(input.notes, 500),
        status: 'Demo candidate', created: existing.created || now() };
      audit(null, 'Sample partner recorded', item.id, item.name);
      return put('partners', item);
    }
  };

  if (!Object.hasOwn(actions, input.action)) fail('Unknown workflow action.', 404);
  return transaction(actions[input.action]);
}
