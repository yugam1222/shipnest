import { action, badge, btn, count, currentMonth, e, empty, field, fmt, form, ic, localDay, money, pair, safeUrl, stamp, stock, table } from './ui.js';

const flow = ['New','Confirmed','Picking','Packed','Label generated','Ready for pickup','Shipped','Out for delivery','Delivered'];
const hidden = (name,value) => '<input type="hidden" name="' + e(name) + '" value="' + e(value) + '">';
const grid = items => '<div class="detail-grid">' + items.map(([key,value]) => pair(key,value)).join('') + '</div>';
const num = (label,name,value = '',min = 0,step = 1) => field(label,name,{type:'number',value,min,step,required:true});
const text = (label,name,value = '',wide = false) => field(label,name,{required:true,value,wide});
const note = (label,name,value = '') => field(label,name,{type:'textarea',wide:true,value});
const choices = (label,name,options,value = '',wide = false) => field(label,name,{choices:options,value,required:true,wide});
const link = (value,label) => safeUrl(value) ? '<a class="text-link" href="' + safeUrl(value) + '" target="_blank" rel="noopener noreferrer">' + e(label) + '</a>' : '';
const optionList = products => products.map(item => [item.id,item.sku + ' · ' + item.name + ' (' + stock(item) + ' available)']);
const buttons = content => '<div class="dialog-actions">' + content + '</div>';
const status = record => '<div class="record-status">' + badge(record.status) + '</div>';

export function orderLine(d) {
  return '<div class="order-line">' + choices('Product / SKU','productId',optionList(d.products)) + num('Quantity','quantity',1,1) +
    field('Declared value (₹)','itemValue',{type:'number',min:0,step:.01}) + field('Packing note','itemNotes') +
    '<button type="button" class="icon-btn remove-line" data-do="remove-order-line" aria-label="Remove order line">' + ic('close',17) + '</button></div>';
}

function timeline(events) {
  return '<ol class="timeline">' + events.toReversed().map(item => '<li><span></span><div><strong>' + e(item.status) +
    '</strong><small>' + e(stamp(item.created)) + ' · ' + e(item.actor) + '</small>' + (item.note ? '<p>' + e(item.note) + '</p>' : '') + '</div></li>').join('') + '</ol>';
}

function orderDetail(d, order) {
  const admin = d.user.role === 'admin';
  const next = flow[flow.indexOf(order.status) + 1];
  const open = !['Cancelled','Returned'].includes(order.status);
  const detailActions = {
    Confirmed:'Confirm & reserve stock', Picking:'Start picking', Packed:'Confirm picks & pack',
    'Label generated':'Record shipping label', 'Ready for pickup':'Schedule pickup', Shipped:'Confirm handover',
    'Out for delivery':'Mark out for delivery', Delivered:'Mark delivered'
  };
  let controls = '';
  if (admin && next && flow.includes(order.status)) controls += action(detailActions[next],'order-step',order.id,'primary');
  if (admin && order.status === 'Exception') controls += action('Resolve exception','resolve-order',order.id,'primary');
  if (admin && open && !['Exception','Delivered'].includes(order.status)) controls += action('Flag exception','flag-order',order.id);
  if (open && !order.shippedAt) controls += action('Cancel before dispatch','cancel-order',order.id);
  if (order.shippedAt) controls += action('Record return','return-create',order.id);
  return status(order) + buttons(controls) + (order.exception ? '<div class="notice">' + e(order.exception.reason) + '</div>' : '') +
    grid([['Recipient',order.recipient],['Phone',order.phone],['Destination',[order.address,order.city,order.state,order.pin].filter(Boolean).join(', ')],
      ['Payment choice',order.payment],['Delivery instructions',order.instructions],['Assigned picker',order.assignee]]) +
    '<h3>Order items</h3>' + table(['Product','SKU','Qty','Location','Packing note'],order.lines.map(item => [
      e(item.name),e(item.sku),count(item.quantity),e(d.products.find(product => product.id === item.productId)?.bin || '—'),e(item.notes || '—')
    ]),'') +
    '<h3>Shipment details</h3>' + grid([['Courier',order.courier],['Tracking / AWB',order.awb],['Packaging',order.packaging],
      ['Parcel',[order.weight ? order.weight + ' g' : '',order.dimensions].filter(Boolean).join(' · ')],['Pickup date',fmt(order.pickupDate)],['Handover reference',order.handover]]) +
    link(order.trackingUrl,'Open courier tracking') +
    '<h3>' + (order.shippedAt ? 'Recorded charges' : 'Estimated charges') + '</h3>' +
    grid([['Fulfilment',money(order.charges.fulfilment)],['Packaging',money(order.charges.packaging)],['Courier',money(order.charges.courier)],
      ['Special handling',money(order.charges.special)],['COD',money(order.charges.cod)],['Tax',money(order.charges.tax)],
      ...(order.offerApplied ? [['Pilot fulfilment credit',money(-order.charges.fulfilment)]] : [])]) +
    '<h3>Status history</h3>' + timeline(order.timeline);
}

function orderStep(order,d) {
  const step = flow[flow.indexOf(order.status) + 1], c = order.charges;
  const fields = {
    Confirmed:'<p class="span-all muted">Confirming reserves available stock. Insufficient stock blocks confirmation.</p>',
    Picking:field('Assign picker','assignee',{value:d.user.name}),
    Packed:order.lines.map(item => num('Picked quantity · ' + item.sku,'picked',item.quantity)).join('') +
      choices('Packaging','packaging',['Standard','Branded']) + num('Weight (g)','weight',order.weight || '',1) +
      text('Parcel dimensions','dimensions',order.dimensions,'yes') + num('Packaging fee (₹)','packagingFee',c.packaging,0,.01) +
      num('Courier fee (₹)','courierFee',c.courier,0,.01) + num('Special handling fee (₹)','specialFee',c.special,0,.01) +
      num('COD fee (₹)','codFee',c.cod,0,.01) + num('Tax (₹)','tax',c.tax,0,.01),
    'Label generated':text('Courier name','courier') + text('Tracking / AWB number','awb') + field('Courier tracking URL','trackingUrl',{type:'url',wide:true}),
    'Ready for pickup':field('Scheduled pickup date','pickupDate',{type:'date',value:localDay(),required:true}),
    Shipped:text('Handover / manifest reference','handover','',true) + field('The courier has accepted the parcel.','confirmed',{type:'checkbox',required:true,wide:true})
  };
  return form('orderStep',(fields[step] || '') + note('Operations note','notes'),'Save status',hidden('id',order.id) + hidden('step',step));
}

function productForm(p) {
  return form('product',
    text('Product name','name',p?.name) + (p ? pair('SKU',p.sku) : text('SKU','sku')) +
    field('Category','category',{value:p?.category}) + field('Product image URL','image',{type:'url',value:p?.image}) +
    num('Weight (g)','weight',p?.weight ?? 0) + field('Dimensions','dimensions',{value:p?.dimensions,placeholder:'L × W × H cm'}) +
    num('Declared value (₹)','value',p?.value ?? 0,0,.01) + (!p ? num('Opening stock','opening',0) : '') +
    num('Low-stock threshold','threshold',p?.threshold ?? 0) + field('Fragile handling','fragile',{type:'checkbox',checked:p?.fragile}),
    p ? 'Save product' : 'Add product',p ? hidden('id',p.id) : '');
}

function returnCreate(d, id) {
  const shipped = d.orders.filter(order => order.shippedAt);
  if (!shipped.length) return empty('No shipped orders','Record a return once an order has been handed to a courier.');
  const selected = shipped.find(order => order.id === id) || shipped[0];
  return form('returnRequest',choices('Original order','orderId',shipped.map(item => [item.id,item.id + ' · ' + item.recipient]),selected.id,true) +
    choices('SKU','productId',selected.lines.map(item => [item.productId,item.sku + ' · ' + item.quantity + ' shipped'])) +
    num('Return quantity','quantity',1,1) + choices('Type','kind',['Return','RTO']) + field('Return tracking reference','tracking') + text('Reason','reason','',true),'Record return');
}

export function renderDialog(command,id,d) {
  const admin = d?.user.role === 'admin';
  const find = key => d?.[key]?.find(item => item.id === id);
  const order = find('orders'), item = find('inbound'), p = find('products'), seller = find('sellers'), ret = find('returns'), ticket = find('tickets');
  const simple = (title,name,fields) => [title,form(name,fields,title,hidden('id',id))];
  switch(command) {
    case 'create-order':
      if (d.seller?.status !== 'Approved / active') return ['Create order',empty('Awaiting pilot approval','An approved seller account can create orders.',btn('Go to onboarding','seller/settings','secondary'))];
      if (!d.products.length) return ['Create order',empty('Add a product first','Your order needs a SKU from your catalogue.',btn('Open products','seller/products','secondary'))];
      return ['Create order',form('order',field('External order ID','external',{placeholder:'Optional seller reference'}) + text('Recipient','recipient') + text('Recipient phone','phone') +
        choices('Payment','payment',['Prepaid','COD requested']) + text('Delivery address','address','',true) + text('City','city') + text('State','state') +
        text('PIN code','pin') + field('Delivery instructions','instructions') +
        '<div class="span-all line-editor"><h3>Order items</h3><div id="order-lines">' + orderLine(d) + '</div>' + action('Add line','add-order-line','','small','plus') + '</div>','Create order')];
    case 'order-detail': return order && [order.id,orderDetail(d,order)];
    case 'order-step': return order && ['Update ' + order.id,orderStep(order,d)];
    case 'flag-order': return simple('Flag exception','orderException',text('Exception reason','reason','',true));
    case 'resolve-order': return simple('Resolve exception','resolveOrder',text('Resolution / action','reason','',true));
    case 'cancel-order': return simple('Cancel order','cancelOrder',text('Cancellation reason','reason','',true));
    case 'create-product': return ['Add product',productForm()];
    case 'edit-product': return p && ['Edit product',productForm(p)];
    case 'stock-detail':
      return p && [p.name,(admin ? buttons(action('Adjust stock','stock-adjust',id,'primary')) : '') +
        (safeUrl(p.image) ? '<img class="product-photo" src="' + safeUrl(p.image) + '" alt="' + e(p.name) + '">' : '') +
        grid([['SKU',p.sku],['Location',p.bin],['Available',count(stock(p))],['On hand',count(p.onHand)],['Reserved',count(p.reserved)],
          ['Damaged',count(p.damaged)],['Quarantined',count(p.quarantined)],['Low-stock threshold',count(p.threshold)]]) +
        '<h3>Movement history</h3>' + table(['Time','Movement','Quantity','Reason','Actor'],d.movements.filter(x => x.productId === p.id).map(x => [e(stamp(x.created)),e(x.type),e(x.quantity),e(x.reason),e(x.actor)]),empty('No movements yet','Stock receipts and adjustments will appear here.'))];
    case 'stock-adjust': return simple('Record stock adjustment','adjustStock',num('Quantity adjustment','delta',0,-100000) + text('Reason','reason','',true));
    case 'inbound-create':
      if (!d.products.length) return ['Create inbound notice',empty('Add a SKU first','Create a product before preparing an inbound shipment.',btn('Open products','seller/products','secondary'))];
      return ['Create inbound notice',form('notice',choices('Product / SKU','productId',optionList(d.products),'',true) + num('Expected quantity','expected',1,1) +
        field('Expected arrival date','date',{type:'date',value:localDay(),required:true}) + pair('Delivery method','Seller drop-off') + note('Receiving notes','notes'),'Submit notice')];
    case 'inbound-detail': {
      if (!item) return null;
      const control = admin && item.status === 'Expected' ? action('Count and receive stock','inbound-receive',id,'primary')
        : admin && item.status === 'Discrepancy' && item.acknowledged ? action('Resolve discrepancy','inbound-resolve',id,'primary')
        : !admin && item.status === 'Discrepancy' && !item.acknowledged ? action('Acknowledge discrepancy','inbound-acknowledge',id,'primary') : '';
      return [item.id,status(item) + buttons(control) + grid([['SKU',item.sku],['Arrival',fmt(item.date)],['Expected',count(item.expected)],
        ['Counted',item.received == null ? '—' : count(item.received)],['Damaged',item.damaged == null ? '—' : count(item.damaged)],
        ['Bin',item.bin],['Received',stamp(item.receivedAt)],['Seller notes',item.notes],['Receiving notes',item.receivingNote],
        ['Acknowledged by',item.acknowledged?.actor],['Resolution',item.resolution],['Method',item.method]]) + link(item.evidence,'Open receiving evidence')];
    }
    case 'inbound-receive': return item && simple('Record receiving count','receive',num('Counted quantity','received',item.expected) +
      num('Damaged quantity','damaged',0) + text('Bin location','bin',item.bin || 'A-01') + field('Evidence URL','evidence',{type:'url'}) + note('Receiving notes','notes'));
    case 'inbound-acknowledge': return simple('Acknowledge discrepancy','acknowledge',note('Notes for Operations','notes'));
    case 'inbound-resolve': return simple('Release verified stock','resolveInbound',text('Resolution reason','reason','',true));
    case 'seller-detail':
      return seller && [seller.brand,status(seller) + buttons(action('Record review','seller-review',id,'primary')) +
        grid([['Contact',seller.name],['Email',seller.email],['Phone',seller.phone],['Billing name',seller.legalName],['City / PIN',[seller.city,seller.pin].filter(Boolean).join(' · ')],
          ['Category',seller.category],['Product type',seller.productType],['Orders/day',seller.volume],['SKU count',seller.skuCount],['Return address',seller.address],
          ['Packaging',seller.packaging],['Special handling',seller.special],['Review reason',seller.review?.reason]]) + link(seller.link,'Open seller sales channel')];
    case 'seller-review': return simple('Save seller review','reviewSeller',choices('Decision','status',['Approved / active','Action required','Rejected','Suspended'],'',true) + text('Reason / serviceability notes','reason','',true));
    case 'return-create': return ['Record return',returnCreate(d,id)];
    case 'return-detail': {
      if (!ret) return null;
      const labels = { Requested:'Mark in transit or receive','In transit':'Receive at hub','Received at hub':'Queue inspection','Inspection pending':'Record inspection' };
      const control = admin && labels[ret.status] ? action(labels[ret.status],'return-inspect',id,'primary')
        : !admin && ret.status === 'Awaiting seller decision' ? action('Choose return decision','return-decision',id,'primary')
        : admin && ret.status === 'Decision submitted' ? action('Approve decision & close','return-close',id,'primary') : '';
      return [ret.id,status(ret) + buttons(control) + grid([['Original order',ret.orderId],['SKU',ret.sku],['Quantity',ret.quantity],['Reason',ret.reason],
        ['Return tracking',ret.tracking],['Condition',ret.condition],['Seller decision',ret.decision],['Notes',ret.notes],['Redispatch reference',ret.redispatchReference],
        ['Handling',ret.fees ? money(ret.fees.handling) : '—'],['Reverse courier',ret.fees ? money(ret.fees.reverse) : '—'],
        ['Additional packaging',ret.fees ? money(ret.fees.packaging) : '—']]) + link(ret.evidence,'Open inspection evidence') + '<h3>Return history</h3>' + timeline(ret.timeline)];
    }
    case 'return-inspect':
      return ret && simple('Save return update','inspectReturn',(ret.status === 'Inspection pending' ?
        hidden('step','Inspected') + choices('Condition','condition',['Resellable','Damaged','Missing parts','Wrong item','Quarantine']) +
        field('Evidence URL','evidence',{type:'url'}) + num('Handling (₹)','handling',0,0,.01) + num('Reverse courier (₹)','reverse',0,0,.01) + num('Packaging (₹)','packagingFee',0,0,.01)
        : choices('Update','step',ret.status === 'Requested' ? ['In transit','Received at hub'] : ret.status === 'In transit' ? ['Received at hub'] : ['Inspection pending'],'',true)) + note('Notes','notes'));
    case 'return-decision': return simple('Submit return decision','returnDecision',choices('Outcome','decision',ret?.condition === 'Resellable' ? ['Restock','Hold','Redispatch'] : ['Hold'],'',true));
    case 'return-close': return simple('Approve and close return','closeReturn',ret?.decision === 'Redispatch' ? text('Redispatch reference','redispatchReference','',true) : '<p class="span-all muted">Approve the seller’s decision and record any return charges.</p>');
    case 'invoice': return ['Generate monthly invoice',form('invoice',(admin ? choices('Seller','sellerId',d.sellers.map(x => [x.id,x.brand]),'',true) : '') +
      field('Billing month','period',{type:'month',required:true,value:currentMonth(),wide:true}),'Generate invoice')];
    case 'plan-change': return ['Select plan','<p class="muted">Select ' + e(d.plans.find(x => x.id === id)?.name) + ' for this demo account. Pricing is provisional.</p>' + form('selectPlan','','Confirm plan',hidden('plan',id))];
    case 'price': {
      const plan = d.plans.find(x => x.id === id);
      return simple('Save provisional pricing','changePricing',id === 'rates' ? num('Minimum fee (₹)','min',plan.fulfilmentMin,0,.01) + num('Maximum fee (₹)','max',plan.fulfilmentMax,0,.01) : num('Monthly price (₹)','price',plan.price,0,.01));
    }
    case 'charge': return ['Record charge',form('addCharge',choices('Seller','sellerId',d.sellers.map(x => [x.id,x.brand]),'',true) +
      choices('Charge type','type',['Subscription','Storage','Packaging','Courier','Return handling','Reverse courier','Special handling','Tax','Credit','Adjustment']) +
      num('Amount (₹)','amount',0,-1000000,.01) + text('Reason / reference','reason','',true),'Record charge')];
    case 'ticket': return ['Create support ticket',form('ticket',text('Subject','subject','',true) + field('Evidence URL','evidence',{type:'url',wide:true}) +
      field('Message','message',{type:'textarea',required:true,wide:true}),'Create ticket')];
    case 'ticket-detail':
      return ticket && [ticket.subject,status(ticket) + '<p>' + e(ticket.message) + '</p>' + link(ticket.evidence,'Open support evidence') +
        ticket.replies.map(x => '<div class="ticket-reply"><strong>' + e(x.actor) + '</strong><small>' + e(stamp(x.created)) + '</small><p>' + e(x.message) + '</p></div>').join('') +
        (ticket.status === 'Closed' ? '' : form('reply',field('Reply','message',{type:'textarea',required:true,wide:true}) +
          (admin ? field('Close ticket after replying','close',{type:'checkbox',wide:true}) : ''),'Send demo reply',hidden('id',id)))];
    case 'partner': {
      const x = find('partners') || {};
      return ['Sample partner candidate',form('partner',text('Candidate name','name',x.name) + choices('Type','type',['Warehouse','Courier'],x.type) +
        text('Service area','area',x.area) + field('Capacity','capacity',{value:x.capacity}) + field('Provisional rates','rate',{value:x.rate}) +
        field('Service commitments','service',{value:x.service}) + note('Notes','notes',x.notes),'Save candidate',x.id ? hidden('id',x.id) : '')];
    }
    case 'csv': return ['Import ' + id + ' from CSV','<p class="muted">Use the template and seller-specific SKUs. Invalid rows and duplicates are reported separately.</p>' +
      buttons(action('Download CSV template','template',id,'secondary','export')) +
      form('importCsv',field('CSV file','csv',{type:'file',required:true,wide:true}),'Import CSV',hidden('kind',id))];
    default: return null;
  }
}
