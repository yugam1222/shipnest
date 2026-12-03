import { action, badge, btn, count, currentMonth, e, empty, field, fmt, form, ic, localDay, mark, money, pair, stock, table } from './ui.js';

const sellerNav = [
  ['Workspace', [['overview','Overview','grid'],['orders','Orders','bag'],['products','Products / SKUs','box'],['inventory','Inventory','stack'],['inbound','Inbound shipments','inbound'],['shipments','Shipments','truck'],['returns','Returns','return']]],
  ['Account', [['billing','Billing & invoices','receipt'],['plan','Subscription & plan','plan'],['analytics','Analytics','chart'],['support','Support','support'],['settings','Settings','settings']]]
];
const adminNav = [
  ['Operations', [['overview','Operations overview','grid'],['sellers','Seller approval','team'],['inbound','Inbound receiving','inbound'],['inventory','Inventory','stack'],['orders','Order queue','list'],['dispatch','Pick, pack & dispatch','box'],['shipments','Courier & tracking','truck'],['returns','Returns & exceptions','return']]],
  ['Management', [['billing','Plans & billing','receipt'],['partners','Partner management','link'],['analytics','Reports','chart'],['support','Support tickets','support'],['audit','Audit log','shield']]]
];

const statusFilter = values => '<label class="sr-only" for="filter-status">Filter by status</label><select id="filter-status" data-filter="status"><option value="">All statuses</option>' + [...new Set(values)].sort().map(value => '<option value="' + e(value) + '">' + e(value) + '</option>').join('') + '</select>';
const searchBar = (statuses, hint = 'Search records', extra = '') => '<div class="table-tools"><label class="table-search">' + ic('search', 18) + '<input type="search" data-filter="search" placeholder="' + e(hint) + '" aria-label="' + e(hint) + '"></label>' + (statuses?.length ? statusFilter(statuses) : '') + extra + '</div>';
const cellLink = (label, command, id, status = '', metadata = '') => '<button class="cell-link" data-do="' + e(command) + '" data-id="' + e(id) + '" data-row-status="' + e(status) + '" data-row-search="' + e(metadata) + '">' + e(label) + '</button>';
const textCell = (value, detail = '') => '<strong>' + e(value) + '</strong>' + (detail ? '<small class="cell-meta">' + e(detail) + '</small>' : '');
const sellerName = (d, id) => d.sellers?.find(seller => seller.id === id)?.brand || d.seller?.brand || '—';
const isAdmin = d => d.user.role === 'admin';
const accessActive = d => d.seller?.status === 'Approved / active';
const sellerAccess = (d, label, command, icon) => accessActive(d) ? action(label, command, '', 'primary', icon) : btn('Complete onboarding', 'seller/settings', 'primary');
const panel = (title, body, controls = '', sub = '') => '<section class="dash-panel"><header><div><h2>' + e(title) + '</h2>' + (sub ? '<p>' + e(sub) + '</p>' : '') + '</div>' + controls + '</header>' + body + '</section>';
const pageHead = (title, description, actions = '') => '<div class="dash-heading"><div><h1>' + e(title) + '</h1><p>' + e(description) + '</p></div><div class="dash-actions">' + actions + '</div></div>';
const amount = items => items.reduce((total, item) => total + item.amount, 0);

function ordersTable(d, rows, tiny = false) {
  const admin = isAdmin(d), products = d.products;
  const headings = tiny ? ['Order', 'Customer', 'Status', 'Date'] :
    ['Order', admin ? 'Seller / recipient' : 'Recipient', 'Items', 'Status', 'Created', 'Tracking'];
  return table(headings, rows.map(order => {
    const meta = [order.external, order.recipient, order.awb, order.courier, ...order.lines.map(line => line.sku), localDay(order.created)].join(' ');
    const id = cellLink(order.id, 'order-detail', order.id, order.status, meta) + (order.external ? '<small class="cell-meta">' + e(order.external) + '</small>' : '');
    const name = admin ? textCell(sellerName(d, order.sellerId), order.recipient + ' · ' + order.city) : textCell(order.recipient, order.city);
    if (tiny) return [id, name, badge(order.status), e(fmt(order.created))];
    return [id, name, textCell(order.lines.map(line => line.quantity + '× ' + line.sku).join(', '),
      admin ? order.lines.map(line => products.find(p => p.id === line.productId)?.bin).filter(Boolean).join(' · ') : ''),
      badge(order.status), e(fmt(order.created)), e(order.awb || '—')];
  }), empty('No orders yet', admin ? 'New seller orders will appear here once submitted.' : 'Create an order or import a CSV to get started.'), 'orders-table');
}

function orderVolume(d) {
  const series = Array.from({ length:7 }, (_, index) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + index - 6);
    const day = localDay(date);
    return { day, label:new Intl.DateTimeFormat('en-IN',{weekday:'short',timeZone:'Asia/Kolkata'}).format(date), amount:d.orders.filter(item => localDay(item.created) === day).length };
  });
  const high = Math.max(4, ...series.map(datum => datum.amount));
  const max = Math.ceil(high / 4) * 4;
  const points = series.map((item, i) => [50 + i * 78, 152 - item.amount * 128 / max]);
  const line = points.map(([x, y], index) => (index ? 'L' : 'M') + x + ' ' + y).join(' ');
  const area = line + ' L' + points.at(-1)[0] + ' 152 L50 152 Z';
  return '<figure class="chart"><svg viewBox="0 0 565 190" role="img" aria-label="Orders by day: ' + e(series.map(item => item.label + ' ' + item.amount).join(', ')) + '"><defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#fa8855" stop-opacity=".34"/><stop offset="100%" stop-color="#fa8855" stop-opacity=".03"/></linearGradient></defs>' +
    [0, 1, 2, 3, 4].map(value => '<line x1="36" y1="' + (152 - value * 32) + '" x2="538" y2="' + (152 - value * 32) + '" stroke="#e9e9ee"/><text x="22" y="' + (156 - value * 32) + '" text-anchor="end">' + (value * max / 4) + '</text>').join('') +
    '<path d="' + area + '" fill="url(#chart-fill)"/><path d="' + line + '" fill="none" stroke="#e76132" stroke-width="3.5" stroke-linejoin="round"/>' +
    points.map(([x, y], i) => '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#fff" stroke="#d6572c" stroke-width="2"><title>' + series[i].label + ': ' + series[i].amount + ' orders</title></circle><text x="' + x + '" y="177" text-anchor="middle">' + series[i].label + '</text>').join('') + '</svg></figure>';
}

function kpi(icon, label, value, detail, color = 'orange') {
  return '<article class="kpi"><span class="kpi-icon kpi-' + color + '">' + ic(icon, 21) + '</span><span>' + e(label) + '</span><strong>' + e(value) + '</strong><small>' + e(detail) + '</small></article>';
}

function attentionLine(dest, icon, title, caption, number, base) {
  return '<a href="#/' + base + '/' + dest + '" class="attention-line"><span class="attention-icon">' + ic(icon, 19) + '</span><span><strong>' + e(title) + '</strong><small>' + e(caption) + '</small></span><b>' + e(number) + '</b>' + ic('chevron', 14) + '</a>';
}

function overview(d, base) {
  const admin = isAdmin(d);
  const today = d.orders.filter(order => localDay(order.created) === localDay()).length;
  const month = d.orders.filter(order => localDay(order.created).slice(0,7) === currentMonth()).length;
  const available = d.products.reduce((sum, product) => sum + stock(product), 0);
  const transit = d.orders.filter(order => ['Shipped','Out for delivery'].includes(order.status)).length;
  const costs = amount(d.charges.filter(item => localDay(item.created).slice(0,7) === currentMonth()));
  const low = d.products.filter(product => stock(product) <= product.threshold);
  const discrepancies = d.inbound.filter(item => item.status === 'Discrepancy').length;
  const openReturns = d.returns.filter(item => item.status !== 'Closed').length;
  const newOrders = d.orders.filter(order => order.status === 'New').length;
  const exceptions = d.orders.filter(order => order.status === 'Exception').length;
  const pipeline = ['New','Confirmed','Picking','Packed','Ready for pickup','Shipped'].map(stage => {
    const n = d.orders.filter(order => order.status === stage).length;
    return '<div><strong>' + n + '</strong><span>' + stage + '</span></div>';
  }).join('');
  const metrics = admin
    ? kpi('list', 'New orders', newOrders, today + ' created today') +
      kpi('box', 'Awaiting pick / pack', d.orders.filter(item => ['Confirmed','Picking'].includes(item.status)).length, 'Confirmed and picking', 'blue') +
      kpi('truck', 'Pickups due', d.orders.filter(item => item.status === 'Ready for pickup').length, 'Awaiting courier handover', 'green') +
      kpi('alert', 'Open order exceptions', exceptions, discrepancies + ' inbound discrepancies', 'red')
    : kpi('bag', 'Orders today', count(today), count(month) + ' this month') +
      kpi('stack', 'Available inventory', count(available), d.products.length + ' SKUs in catalogue', 'green') +
      kpi('truck', 'Shipments in transit', count(transit), count(openReturns) + ' open returns', 'blue') +
      kpi('receipt', 'Month-to-date cost', money(costs), (d.plans.find(p => p.id === d.seller.plan)?.name || 'Pilot') + ' · ' + (d.seller.subscription || 'Pending'), 'purple');

  const attention = admin
    ? attentionLine('sellers','team','Seller approvals','Profiles awaiting review',d.sellers.filter(item => item.status === 'Pending review').length,base) +
      attentionLine('inbound','inbound','Inbound arrivals','Expected at the demo hub',d.inbound.filter(item => item.status === 'Expected').length,base) +
      attentionLine('inbound','alert','Inbound discrepancies','Counts awaiting resolution',discrepancies,base) +
      attentionLine('returns','return','Returns to resolve','Open return records',openReturns,base)
    : attentionLine('inventory','alert','Low stock',low.length ? low[0].sku + (low.length > 1 ? ' and other low-stock items' : ' is at or below its threshold') : 'No SKUs at threshold',low.length,base) +
      attentionLine('inbound','inbound','Inbound discrepancies','Counts awaiting review',discrepancies,base) +
      attentionLine('returns','return','Open returns','Check progress and next steps',openReturns,base) +
      attentionLine('orders','list','Order exceptions','Orders needing review',exceptions,base);
  const heading = admin ? 'Operations overview' : d.seller.id === 'SEL-STUDIO' ? 'Welcome back, ' + d.user.name.split(' ')[0] : d.seller.brand + ' overview';
  return pageHead(heading, admin ? 'Keep receiving, fulfilment and courier handover moving.' : 'Here’s what’s happening across your fulfilment workspace.', admin ? btn('View order queue', base + '/orders', 'primary', 'list') : sellerAccess(d,'Create order','create-order','plus')) +
    (!admin && !accessActive(d) ? '<div class="notice">' + badge(d.seller.status) + '<span>' + e(d.seller.review?.reason || 'Complete your business profile to submit your application for review.') + '</span>' + btn('View onboarding', 'seller/settings', 'plain') + '</div>' : '') +
    '<div class="metrics">' + metrics + '</div>' +
    (admin ? panel('Fulfilment pipeline', '<div class="pipeline">' + pipeline + '</div>', '', 'Current order stages') : '') +
    '<div class="dash-columns">' + panel('Order activity', orderVolume(d), '<span class="subtle-tag">Last 7 days</span>', 'Orders created per day') +
    panel('Needs attention', '<div class="attention">' + attention + '</div>') + '</div>' +
    panel('Recent orders', ordersTable(d,d.orders.slice(0,5),true), btn(admin ? 'Order queue' : 'All orders',base + '/orders','small'));
}

function orders(d, section) {
  const admin = isAdmin(d), dispatch = section === 'dispatch', tracking = section === 'shipments';
  const rows = d.orders.filter(item => dispatch ? ['Confirmed','Picking','Packed','Label generated','Ready for pickup'].includes(item.status) : tracking ? item.shippedAt || ['Label generated','Ready for pickup'].includes(item.status) : true);
  const options = section === 'orders' && !admin ? action('Import CSV','csv','orders','secondary','upload') + sellerAccess(d,'Create order','create-order','plus')
    : action('Export CSV','export','orders','secondary','export');
  const title = tracking ? admin ? 'Courier & tracking' : 'Shipments & tracking' : dispatch ? 'Pick, pack & dispatch' : admin ? 'Order queue' : 'Orders';
  const description = tracking ? 'View courier, AWB and manually recorded tracking events.' :
    dispatch ? 'Open an order to check bin locations, confirm picked quantities and record courier handover.' :
      'Search orders and open a record to view items, charges, tracking and status history.';
  const date = '<label class="inline-field">Created <input type="date" aria-label="Filter by creation date" data-filter="date"></label>';
  const courier = tracking && rows.some(row => row.courier) ? '<select aria-label="Filter by courier" data-filter="courier"><option value="">All couriers</option>' + [...new Set(rows.map(row => row.courier).filter(Boolean))].map(name => '<option>' + e(name) + '</option>').join('') + '</select>' : '';
  return pageHead(title, description, options) + panel(tracking ? 'Shipment register' : dispatch ? 'Fulfilment queue' : 'Order register', searchBar(rows.map(order => order.status), 'Search orders, customers, SKUs or AWBs', date + courier) + ordersTable(d, rows));
}

function products(d, section) {
  const catalogue = section === 'products', admin = isAdmin(d);
  const buttons = catalogue ? action('Import CSV','csv','products','secondary','upload') + action('Add product','create-product','','primary','plus') :
    action('Export CSV','export','products','secondary','export');
  const headings = catalogue ? ['Product','SKU','Category','Weight','Handling','Stock'] : ['Product / SKU', ...(admin ? ['Seller'] : []), 'On hand','Reserved','Available','Damaged / held','Returned','Location'];
  const rows = d.products.map(product => {
    const status = stock(product) <= product.threshold ? 'Low stock' : 'In stock';
    const name = cellLink(product.name, catalogue ? 'edit-product' : 'stock-detail',product.id,status, product.sku + ' ' + product.facility + ' ' + product.bin);
    if (catalogue) return [name, e(product.sku), e(product.category || '—'), product.weight ? e(product.weight + ' g') : '—', e(product.fragile ? 'Fragile' : 'Standard'), badge(status)];
    return [name + '<small class="cell-meta">' + e(product.sku) + '</small>', ...(admin ? [e(sellerName(d,product.sellerId))] : []), count(product.onHand), count(product.reserved), textCell(count(stock(product))) + (status === 'Low stock' ? badge(status) : ''), count(product.damaged + product.quarantined), count(product.returned), textCell(product.bin, product.facility)];
  });
  return pageHead(catalogue ? 'Products / SKUs' : 'Inventory', catalogue ? 'Manage product information and seller-specific SKUs.' : 'See available stock, reserved quantities, low-stock thresholds and the movement ledger.', buttons) +
    panel(catalogue ? 'Product catalogue' : 'Stock by SKU', searchBar(['In stock','Low stock'], 'Search product, SKU, seller or bin') + table(headings,rows,empty('No products yet',admin ? 'Seller products will appear as they are created.' : 'Add your first SKU to begin tracking inventory.',!admin ? action('Add product','create-product','','secondary','plus') : '')));
}

function inbound(d) {
  const admin = isAdmin(d);
  return pageHead(admin ? 'Inbound receiving' : 'Inbound shipments',admin ? 'Check quantities, log discrepancies and release verified stock into inventory.' : 'Tell the hub what is arriving and review any receiving discrepancies.',admin ? '' : sellerAccess(d,'Create inbound notice','inbound-create','plus')) +
    panel('Inbound register', searchBar(d.inbound.map(item => item.status), 'Search inbound ID or SKU') + table(
      ['Inbound ID', ...(admin ? ['Seller'] : []),'SKU','Expected','Received','Arrival','Status'],
      d.inbound.map(item => [cellLink(item.id,'inbound-detail',item.id,item.status,item.sku),...(admin ? [e(sellerName(d,item.sellerId))] : []), e(item.sku), count(item.expected), item.received == null ? '—' : count(item.received), e(fmt(item.date)), badge(item.status)]),
      empty('No inbound shipments','Create a notice with a SKU, quantity and expected arrival to see it here.')));
}

function returns(d) {
  const admin = isAdmin(d);
  return pageHead(admin ? 'Returns & exceptions' : 'Returns','Follow return intake, inspection, seller decisions and final charges.',action('Record return','return-create','','primary','plus')) +
    (admin && d.orders.some(order => order.status === 'Exception') ? panel('Order exceptions',ordersTable(d,d.orders.filter(order => order.status === 'Exception'))) : '') +
    panel('Return register',searchBar(d.returns.map(item => item.status), 'Search return ID, order or SKU') + table(
      ['Return ID', ...(admin ? ['Seller'] : []), 'Order','SKU','Reason','Condition','Status'],
      d.returns.map(item => [cellLink(item.id,'return-detail',item.id,item.status,item.orderId + ' ' + item.sku),...(admin ? [e(sellerName(d,item.sellerId))] : []),e(item.orderId),textCell(item.sku,item.quantity + ' unit(s)'),e(item.reason),e(item.condition || '—'),badge(item.status)]),
      empty('No returns yet','Once there is a shipped order, you can record and track its return here.')));
}

function sellerManagement(d) {
  return pageHead('Seller approval','Review onboarding, check serviceability and record an approval decision.') +
    panel('Seller register',searchBar(d.sellers.map(item => item.status), 'Search seller, location or category') + table(
      ['Seller','Location','Category','Orders / day','Plan','Status'],
      d.sellers.map(item => [cellLink(item.brand || item.id,'seller-detail',item.id,item.status,item.city + ' ' + item.category) + '<small class="cell-meta">' + e(item.id) + '</small>',e([item.city,item.pin].filter(Boolean).join(' · ') || '—'),e(item.category || '—'),e(item.volume ?? '—'),e(d.plans.find(plan => plan.id === item.plan)?.name || '—'),badge(item.status)]),empty('No sellers yet','Seller profiles appear after demo signup.')));
}

function billing(d) {
  const admin = isAdmin(d);
  const invoiceOptions = action('Generate invoice','invoice','','primary','plus');
  const overall = '<div class="metrics finance-metrics">' +
    kpi('receipt','Running cost',money(amount(d.charges)),'All itemised charges to date') +
    kpi('plan','Invoiced',money(d.invoices.reduce((sum,item) => sum + item.total,0)),d.invoices.length + ' invoices','blue') +
    kpi('chart','This month',money(amount(d.charges.filter(item => localDay(item.created).slice(0,7) === currentMonth()))),'Current month in India','green') + '</div>';
  const catalogue = admin ? panel('Provisional plan catalogue','<div class="dashboard-plans">' + d.plans.filter(item => item.id !== 'rates').map(item => '<div><h3>' + e(item.name) + '</h3><strong>' + (item.price ? e(money(item.price)) + ' / month' : 'Usage-based') + '</strong>' + (item.id === 'payg' ? '' : action('Edit price','price',item.id,'small')) + '</div>').join('') + '</div>',action('Edit fulfilment range','price','rates','small')) +
    panel('Seller subscriptions',table(['Seller','Plan','State','Requested change'],d.sellers.map(item => [e(item.brand),e(d.plans.find(plan => plan.id === item.plan)?.name || '—'),badge(item.subscription || 'Pending'),e(item.requestedPlan || '—')]),empty('No subscriptions','Plans are selected during seller onboarding.'))) : '';
  return pageHead(admin ? 'Plans & billing' : 'Billing & invoices', 'Review itemised charges and download monthly demo invoices.', invoiceOptions) + overall + catalogue +
    panel('Cost ledger', table(['Date','Charge type','Reference',...(admin ? ['Seller'] : []),'Amount'],
      d.charges.map(item => [e(fmt(item.created)),textCell(item.type),e(item.reference),...(admin ? [e(sellerName(d,item.sellerId))] : []),e(money(item.amount))]),empty('No charges yet','Charges appear after courier handover, approved returns or an Operations adjustment.')),
      action('Export CSV','export','charges','small','export') + (admin ? action('Record charge','charge','','small','plus') : '')) +
    panel('Monthly invoices',table(['Invoice','Period','Issued','Due','Total','Status',''],
      d.invoices.map(item => [textCell(item.id,item.seller),e(item.period),e(fmt(item.created)),e(fmt(item.due)),e(money(item.total)),badge(item.status),'<a class="btn btn-small" href="/api/invoices/' + e(item.id) + '">' + ic('export',15) + ' PDF</a>']),
      empty('No invoices yet','Generate an invoice for a month that has uninvoiced charges.')));
}

function subscription(d) {
  const seller = d.seller;
  const remaining = 20 - d.orders.filter(item => item.offerApplied).length;
  const activePlan = d.plans.find(item => item.id === seller.plan);
  return pageHead('Subscription & plan','See your proposed plan, pilot usage and other plan options.') +
    panel('Current plan','<div class="detail-grid">' + pair('Plan',activePlan?.name) + pair('State',seller.subscription || 'Pending') + pair('Pilot start',fmt(seller.trialStart)) + pair('Pilot expiry','To be confirmed') +
      pair('Free fulfilment orders remaining',Math.max(0,remaining) + ' of 20') + pair('Plan changes','Payment and renewal are planned') + '</div>') +
    panel('Plan options','<div class="dashboard-plans">' + d.plans.filter(item => item.id !== 'rates').map(item => '<div><h3>' + e(item.name) + '</h3><strong>' + (item.price ? e(money(item.price)) + ' / month' : 'Usage-based') + '</strong><p>' + e(item.features) + '</p>' + (item.id === seller.plan ? badge('Current plan') : action('Select plan','plan-change',item.id,'small')) + '</div>').join('') + '</div>', '', 'All pricing and entitlements are provisional.');
}

function analytics(d) {
  const orders = d.orders, shipped = orders.filter(order => order.shippedAt), delivered = orders.filter(order => order.timeline.some(event => event.status === 'Delivered'));
  const returned = new Set(d.returns.filter(item => item.kind !== 'RTO' && delivered.some(order => order.id === item.orderId)).map(item => item.orderId));
  const rto = new Set(d.returns.filter(item => item.kind === 'RTO' && shipped.some(order => order.id === item.orderId)).map(item => item.orderId));
  const packing = orders.map(order => {
    const start = order.timeline.find(item => item.status === 'Picking'), end = order.timeline.find(item => item.status === 'Packed');
    return start && end ? (Date.parse(end.created) - Date.parse(start.created)) / 60000 : null;
  }).filter(item => item !== null);
  const pct = (n, base) => base ? (n * 100 / base).toFixed(1) + '%' : '—';
  const admin = isAdmin(d);
  const ages = d.products.map(item => [textCell(item.name,item.sku),count(stock(item)),e(Math.max(0,Math.floor((Date.now() - Date.parse(item.created))/86400000)) + ' days')]);
  const sellerReport = admin ? panel('Activity by seller', table(['Seller','Orders','Shipped','Recorded charges'],d.sellers.map(item => [e(item.brand),count(orders.filter(order => order.sellerId === item.id).length),count(shipped.filter(order => order.sellerId === item.id).length),e(money(amount(d.charges.filter(charge => charge.sellerId === item.id))))]),empty('No seller activity','Seller activity appears after order intake and fulfilment.'))) : '';
  return pageHead(admin ? 'Reports' : 'Analytics','Operational metrics from the workspace’s sample and locally created records.',action('Export orders','export','orders','secondary','export')) +
    '<div class="metrics">' + kpi('clock','Average packing time',packing.length ? Math.round(packing.reduce((sum,m) => sum + m,0)/packing.length) + ' min' : '—','Picking start to packed') +
    kpi('truck','On-time dispatch','—','Dispatch cutoff to be confirmed','blue') +
    kpi('return','Return rate',pct(returned.size,delivered.length),returned.size + ' of ' + delivered.length + ' delivered orders','green') +
    kpi('alert','RTO rate',pct(rto.size,shipped.length),rto.size + ' of ' + shipped.length + ' shipped orders','red') + '</div>' +
    panel('Order activity',orderVolume(d),'','Orders created per day · last 7 days') + sellerReport +
    panel('Inventory ageing',table(['Product','Available','Time since SKU created'],ages,empty('No stocked SKUs','Add products or receive stock to begin tracking inventory.')),'','SKU age is a demo proxy. Batch-level ageing needs receipt allocation.');
}

function support(d) {
  const admin = isAdmin(d) || d.user.role === 'support';
  return pageHead(admin ? 'Support tickets' : 'Support','Record questions, evidence links and responses.',admin ? '' : action('Create ticket','ticket','','primary','plus')) +
    panel('Tickets',searchBar(d.tickets.map(item => item.status), 'Search tickets or subjects') + table(
      ['Ticket','Subject',...(admin ? ['Seller'] : []),'Created','Status'],
      d.tickets.map(item => [cellLink(item.id,'ticket-detail',item.id,item.status,item.subject),e(item.subject),...(admin ? [e(sellerName(d,item.sellerId))] : []),e(fmt(item.created)),badge(item.status)]),
      empty('No support tickets',admin ? 'Seller support requests will appear here.' : 'Create a ticket if you need help with stock, orders or billing.')));
}

function settings(d) {
  const seller = d.seller;
  const defaultPlan = new URLSearchParams(location.hash.split('?')[1] || '').get('plan');
  const options = { required:true };
  return pageHead('Settings & onboarding','Complete your seller profile and review your pilot preferences.') +
    '<div class="notice">' + badge(seller.status) + '<span>' + e(seller.review?.reason || 'Operations checks serviceability, restrictions and capacity before activating fulfilment.') + '</span></div>' +
    panel('Business profile',
      form('profile',
        field('Brand name','brand',{...options,value:seller.brand}) + field('Legal / billing name','legalName',{value:seller.legalName}) +
        field('Contact person','name',{...options,value:seller.name}) + field('Business email','email',{...options,type:'email',value:seller.email}) +
        field('Business phone','phone',{...options,type:'tel',value:seller.phone}) + field('Business category','category',{...options,value:seller.category,placeholder:'Home & lifestyle'}) +
        field('Website or sales channel link','link',{type:'url',value:seller.link,wide:true}) +
        field('Pickup / return address','address',{...options,type:'textarea',value:seller.address,wide:true}) +
        field('City','city',{...options,value:seller.city}) + field('PIN code','pin',{...options,value:seller.pin}) +
        field('Expected orders per day','volume',{...options,type:'number',min:0,value:seller.volume}) + field('SKU count','skuCount',{...options,type:'number',min:0,value:seller.skuCount}) +
        field('Product type','productType',{...options,value:seller.productType}) + field('Expected inbound stock','expectedStock',{type:'number',min:0,value:seller.expectedStock ?? 0}) +
        field('Packaging preference','packaging',{choices:['Standard','Branded'],value:seller.packaging || 'Standard'}) +
        field('Special handling','special',{value:seller.special,placeholder:'Fragile, oversized or other handling'}) +
        field('Contact method','preferred',{choices:['Email','Phone'],value:seller.preferred || 'Email'}) +
        field('Plan preference','plan',{choices:d.plans.filter(item => item.id !== 'rates').map(item => [item.id,item.name]),value:defaultPlan || seller.plan}) +
        field('Notify me about stock, order and billing events when available','notifications',{type:'checkbox',checked:seller.notifications,wide:true}) +
        (!accessActive(d) ? field('I acknowledge the pilot terms, privacy notice and provisional pricing.','agree',{type:'checkbox',required:true,wide:true}) : ''),
        accessActive(d) ? 'Save business profile' : 'Submit for approval')) +
    panel('Onboarding checklist','<div class="checklist">' +
      [['Create your demo account',true],['Complete your business profile',seller.status !== 'Draft'],['Receive Operations approval',accessActive(d)],
       ['Add your catalogue',d.products.length > 0],['Prepare and send stock',d.inbound.length > 0]].map(([title,complete]) => '<div><span class="' + (complete ? 'done' : '') + '">' + (complete ? ic('check',15) : '') + '</span>' + e(title) + '</div>').join('') + '</div>') +
    panel('Integrations & access','<div class="detail-grid">' + pair('Order intake','Manual entry and CSV') + pair('Shopify / channel imports','Planned') + pair('Courier APIs','Planned · manual tracking available') + pair('WhatsApp / SMS automation','Planned') + pair('Team access','Additional seller roles planned') + pair('Authentication','Local demo session') + '</div>');
}

function partners(d) {
  return pageHead('Partner management','Record sample warehouse and courier candidates. Pilot partners are pending due diligence.',action('Add candidate','partner','','primary','plus')) +
    panel('Partner candidates',table(['Name','Type','Service area','Capacity','Rates','Status'],d.partners.map(item => [cellLink(item.name,'partner',item.id),e(item.type),e(item.area),e(item.capacity || '—'),e(item.rate || '—'),badge(item.status)]),
      empty('No partner candidates yet','Add a sample partner to capture proposed coverage, rates and capacity.')));
}

function audit(d) {
  return pageHead('Audit log','Review timestamped actions for inventory, fulfilment, seller review and billing.') +
    panel('Activity history', searchBar(null,'Search actor, event or reference') + table(['Time','Actor','Event','Reference','Detail'],
      d.audit.map(item => [e(new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(item.created))),e(item.actor),textCell(item.action),e(item.reference),e(item.detail || '—')]),
      empty('No recorded activity','Workflow actions appear here after they are saved.')));
}

export function dashboard(d, section) {
  const admin = isAdmin(d), base = admin ? 'admin' : 'seller';
  const menu = admin ? adminNav : sellerNav;
  const label = admin ? 'Operations' : 'Seller workspace';
  const initials = (admin ? 'SN' : d.user.name.split(' ').slice(0,2).map(word => word[0]).join('')).toUpperCase();
  const sidebar = menu.map(([group, items]) => '<div class="sidebar-group"><span>' + group + '</span>' + items.map(([route,name,icon]) =>
    '<a href="#/' + base + '/' + route + '" ' + (route === section ? 'aria-current="page"' : '') + '>' + ic(icon,18) + e(name) + '</a>').join('') + '</div>').join('');
  const views = {
    overview: () => overview(d,base), orders:() => orders(d,'orders'), dispatch:() => orders(d,'dispatch'), shipments:() => orders(d,'shipments'),
    products:() => products(d,'products'), inventory:() => products(d,'inventory'), inbound:() => inbound(d), returns:() => returns(d),
    sellers:() => sellerManagement(d), billing:() => billing(d), plan:() => subscription(d), analytics:() => analytics(d),
    support:() => support(d), settings:() => settings(d), partners:() => partners(d), audit:() => audit(d)
  };
  const allowed = menu.some(([,items]) => items.some(([route]) => route === section));
  return '<div class="dashboard"><aside class="sidebar" id="workspace-nav">' + mark(true) + '<div class="workspace-lockup"><span>' + ic(admin ? 'stack' : 'bag',20) + '</span><div><b>' + e(admin ? 'ShipNest Ops' : d.seller.brand) + '</b><small>' + label + '</small></div></div><nav aria-label="Workspace navigation">' + sidebar + '</nav><div class="sidebar-bottom"><a href="#/demo">' + ic('layers',18) + ' Switch workspace</a><button data-do="logout">' + ic('logout',18) + ' Sign out</button></div></aside>' +
    '<div class="dash-frame"><header class="dash-top"><div><button type="button" class="icon-btn dash-menu" aria-label="Toggle workspace navigation" aria-controls="workspace-nav" aria-expanded="false" data-do="toggle-dash-nav">' + ic('menu',22) + '</button><span>' + label + '</span>' + ic('chevron',14) + '<b>' + e(menu.flatMap(item => item[1]).find(item => item[0] === section)?.[1] || 'Overview') + '</b></div><div><span class="demo-tag"><span></span> Demo workspace</span><a class="avatar" title="' + e(admin ? 'Switch workspace' : 'Open account settings') + '" aria-label="' + e(admin ? 'Switch workspace' : 'Open account settings') + '" href="#/' + (admin ? 'demo' : 'seller/settings') + '">' + e(initials) + '</a></div></header><main id="main-content" class="dash-main">' + (allowed && views[section] ? views[section]() : overview(d,base)) + '</main></div></div>';
}
