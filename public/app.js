import { marketing } from './marketing.js';
import { dashboard } from './dashboard.js';
import { orderLine, renderDialog } from './dialogs.js';
import { btn, e, ic, money, stock } from './ui.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
let data = null;
let plans = [];
let timer;
let version = 0;

async function request(path, value) {
  const config = value === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(value)
  };
  const response = await fetch('/api/' + path,config);
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'The request failed.'),{status:response.status});
  return result;
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('visible'),4300);
}

async function render(scroll = true) {
  const revision = ++version;
  const [route, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [page, section = 'overview'] = route.split('/');
  dialog.close();
  try {
    if (page === 'seller' || page === 'admin') {
      const latest = await request('workspace');
      if (revision !== version) return;
      if (latest.user.role !== page) {
        location.hash = '/demo';
        notify('Choose the matching demo workspace first.');
        return;
      }
      data = latest;
      app.innerHTML = dashboard(data,section);
      document.title = (page === 'admin' ? 'Operations' : 'Seller workspace') + ' | ShipNest';
    } else {
      document.title = 'ShipNest — You sell. We fulfil.';
      if (!plans.length || page === 'pricing' || page === '') plans = await request('plans');
      if (revision !== version) return;
      app.innerHTML = marketing(page,plans,new URLSearchParams(query || ''));
    }
    if (scroll) window.scrollTo({top:0,behavior:'instant'});
  } catch (error) {
    if (revision !== version) return;
    if (error.status === 401) { location.hash = '/demo'; return; }
    app.innerHTML = '<main class="fatal"><h1>ShipNest</h1><p>' + e(error.message || 'The local server is unavailable.') + '</p>' + btn('Back to home','','primary') + '</main>';
  }
}

function showDialog(title, body) {
  dialog.innerHTML = '<div class="dialog-inner"><header><h2 id="dialog-title">' + e(title) +
    '</h2><button type="button" data-do="close-dialog" class="icon-btn" aria-label="Close dialog">' + ic('close',23) +
    '</button></header><div class="dialog-content">' + body + '</div></div>';
  dialog.setAttribute('aria-labelledby','dialog-title');
  if (!dialog.open) dialog.showModal();
  else dialog.scrollTop = 0;
}

function openDetail(command, id) {
  const view = renderDialog(command,id,data);
  if (view) showDialog(...view);
}

function downloadCsv(filename, rows) {
  const csv = rows.map(row => row.map(item => {
    let value = String(item ?? '');
    if (typeof item === 'string' && /^[=+@\-\t\r]/.test(value)) value = "'" + value;
    return '"' + value.replace(/"/g,'""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url),2000);
}

function exportCsv(id) {
  const datasets = {
    orders: [['id','external','recipient','city','status','skus','courier','awb','created'], ...data.orders.map(x => [x.id,x.external,x.recipient,x.city,x.status,x.lines.map(line => line.sku + ':' + line.quantity).join(' '),x.courier,x.awb,x.created])],
    charges: [['date','type','reference','seller','amount_inr'], ...data.charges.map(x => [x.created,x.type,x.reference,x.sellerId,x.amount])],
    products: [['sku','name','category','on_hand','reserved','available','damaged','quarantined','returned','threshold','facility','bin'], ...data.products.map(x => [x.sku,x.name,x.category,x.onHand,x.reserved,stock(x),x.damaged,x.quarantined,x.returned,x.threshold,x.facility,x.bin])]
  };
  downloadCsv('shipnest-' + id + '.csv', datasets[id]);
}

function updateFilters(panel) {
  const search = panel.querySelector('[data-filter="search"]')?.value.toLowerCase().trim() || '';
  const status = panel.querySelector('[data-filter="status"]')?.value || '';
  const date = panel.querySelector('[data-filter="date"]')?.value || '';
  const courier = panel.querySelector('[data-filter="courier"]')?.value.toLowerCase() || '';
  const rows = [...panel.querySelectorAll('tbody tr')];
  if (!rows.length) return;
  let visible = 0;
  for (const row of rows) {
    const marker = row.querySelector('[data-row-status]');
    const extra = marker?.dataset.rowSearch?.toLowerCase() || '';
    row.hidden = Boolean((status && marker?.dataset.rowStatus !== status) ||
      (search && !(row.textContent.toLowerCase() + ' ' + extra).includes(search)) ||
      (date && !extra.includes(date)) || (courier && !extra.includes(courier)));
    if (!row.hidden) visible++;
  }
  let message = panel.querySelector('.filter-empty');
  if (!message) {
    message = document.createElement('p');
    message.className = 'filter-empty';
    message.textContent = 'No records match these filters.';
    panel.append(message);
  }
  message.hidden = visible !== 0;
}

document.addEventListener('click',async event => {
  const target = event.target.closest('[data-do]');
  if (!target) return;
  const { do:command, id = '' } = target.dataset;
  if (command === 'close-dialog') { dialog.close(); return; }
  if (command === 'toggle-public-nav' || command === 'toggle-dash-nav') {
    const group = command === 'toggle-public-nav' ? target.closest('.site-nav') : document.querySelector('.dashboard');
    target.setAttribute('aria-expanded', String(group.classList.toggle('menu-open')));
    return;
  }
  if (command === 'demo' || command === 'logout') {
    target.disabled = true;
    try {
      if (command === 'logout') {
        await request('logout',{}); data = null; location.hash = '/';
      } else {
        const result = await request('demo',{role:id});
        location.hash = '/' + result.role + '/overview';
      }
    } catch (error) { notify(error.message); }
    finally { target.disabled = false; }
    return;
  }
  if (command === 'template') {
    const rows = id === 'orders'
      ? [['external','recipient','phone','address','city','state','pin','sku','quantity','payment'],['SS-EXAMPLE','Sample Customer','9000000000','Sample address','Delhi','Delhi','110024',data.products[0]?.sku || 'MY-SKU',1,'Prepaid']]
      : [['name','sku','opening','category','weight','dimensions','value','threshold','fragile'],['Sample product','EXAMPLE-01',10,'Home & lifestyle',100,'10 x 10 x 10 cm',249,3,'false']];
    downloadCsv('shipnest-' + id + '-template.csv',rows);
    return;
  }
  if (command === 'export') { exportCsv(id); return; }
  if (command === 'add-order-line') {
    const lines = dialog.querySelector('#order-lines');
    lines.insertAdjacentHTML('beforeend',orderLine(data));
    lines.lastElementChild.querySelector('select').focus();
    return;
  }
  if (command === 'remove-order-line') {
    const line = target.closest('.order-line');
    if (line.parentElement.children.length > 1) line.remove();
    else notify('An order needs at least one line.');
    return;
  }
  openDetail(command,id);
});

document.addEventListener('input',event => {
  const target = event.target;
  if (target.matches('[data-filter]')) updateFilters(target.closest('.dash-panel'));
});
document.addEventListener('change',event => {
  const target = event.target;
  if (target.matches('[data-filter]')) updateFilters(target.closest('.dash-panel'));
  if (target.matches('[data-form="returnRequest"] select[name="orderId"]')) {
    const order = data.orders.find(item => item.id === target.value);
    target.form.querySelector('select[name="productId"]').innerHTML = order.lines.map(item => '<option value="' + e(item.productId) + '">' + e(item.sku + ' · ' + item.quantity + ' shipped') + '</option>').join('');
  }
});

const details = {
  orderStep:'order-detail', orderException:'order-detail', resolveOrder:'order-detail', cancelOrder:'order-detail',
  receive:'inbound-detail', acknowledge:'inbound-detail', resolveInbound:'inbound-detail', inspectReturn:'return-detail',
  returnDecision:'return-detail', closeReturn:'return-detail', reviewSeller:'seller-detail', reply:'ticket-detail'
};

document.addEventListener('submit',async event => {
  const node = event.target.closest('[data-form]');
  if (!node) return;
  event.preventDefault();
  const type = node.dataset.form;
  const fields = new FormData(node);
  const payload = Object.fromEntries(fields);
  const errorBox = node.querySelector('.form-error');
  const button = node.querySelector('button[type="submit"]');
  errorBox.hidden = true;
  button.disabled = true;
  try {
    for (const checkbox of node.querySelectorAll('input[type="checkbox"]')) payload[checkbox.name] = checkbox.checked;
    if (type === 'order') {
      payload.lines = [...node.querySelectorAll('.order-line')].map(line => ({
        productId:line.querySelector('[name="productId"]').value,quantity:line.querySelector('[name="quantity"]').value,
        value:line.querySelector('[name="itemValue"]').value || undefined,notes:line.querySelector('[name="itemNotes"]').value
      }));
    }
    if (type === 'orderStep' && payload.step === 'Packed') payload.picked = fields.getAll('picked');
    if (type === 'importCsv') {
      if (!payload.csv?.size || payload.csv.size > 200000) throw new Error('Select a CSV file under 200 KB.');
      payload.csv = await payload.csv.text();
    }
    if (type === 'signup' || type === 'login') {
      await request(type,payload);
      const plan = ['starter','growth','scale','payg'].includes(payload.plan) ? '?plan=' + payload.plan : '';
      location.hash = type === 'signup' ? '/seller/settings' + plan : '/seller/overview';
      return;
    }
    if (type === 'contact') {
      await request('contact',payload); node.reset(); notify('Demo enquiry saved on this device.');
      return;
    }
    const result = await request('action',{...payload,action:type});
    await render(false);
    if (type === 'importCsv') {
      showDialog('CSV import results','<p>' + e(result.imported) + ' row(s) imported. ' + e(result.errors.length) + ' row(s) need attention.</p>' +
        (result.errors.length ? '<ul class="csv-errors">' + result.errors.map(item => '<li><strong>Row ' + e(item.row) + '</strong> ' + e(item.message) + '</li>').join('') + '</ul>' : ''));
    } else if (type === 'invoice') {
      showDialog('Invoice generated','<p>' + e(result.id) + ' · ' + e(result.period) + ' · ' + e(money(result.total)) +
        '</p><a class="btn btn-primary" href="/api/invoices/' + e(result.id) + '">' + ic('export',17) + ' Download invoice PDF</a>');
    } else {
      if (details[type]) openDetail(details[type],payload.id);
      notify(type === 'order' ? 'Order created.' : 'Saved.');
    }
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  } finally { button.disabled = false; }
});

dialog.addEventListener('click',event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
document.querySelector('.skip').addEventListener('click',event => {
  event.preventDefault();
  const main = document.querySelector('#main-content');
  if (main) { main.tabIndex = -1; main.focus(); }
});
window.addEventListener('hashchange',() => render());
render();
