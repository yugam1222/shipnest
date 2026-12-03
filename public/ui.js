const glyphs = {
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bag: '<path d="M5 7h14l2 14H3L5 7zM9 9V6a3 3 0 0 1 6 0v3"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  stack: '<path d="M3 20h18M5 20v-6h14v6M5 14v-5h6v5m2 0V9h6v5M8 9V4h8v5"/>',
  inbound: '<path d="M12 2v12m-4-4 4 4 4-4M4 14v6h16v-6"/>',
  truck: '<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8M5 17a2 2 0 1 0 4 0m7 0a2 2 0 1 0 4 0"/>',
  return: '<path d="M9 6H5l4-4M5 6l4 4M5 6h10a6 6 0 0 1 0 12H7"/>',
  receipt: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3zm4 5h6m-6 4h6m-6 4h3"/>',
  plan: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
  chart: '<path d="M4 3v17h17M8 16v-4m5 4V7m5 9V4"/>',
  support: '<path d="M4 13v-1a8 8 0 1 1 16 0v1m-16 0a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2zm0 3v2a3 3 0 0 1-3 3h-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  team: '<path d="M15 21v-2a6 6 0 0 0-12 0v2m18 0v-2a5 5 0 0 0-4-5"/><circle cx="9" cy="7" r="4"/><path d="M17 3a4 4 0 0 1 0 8"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 3.5 7v5c0 5 4 8 8.5 10 4.5-2 8.5-5 8.5-10V7L12 3Z"/><path d="m8 12 3 3 5-6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  alert: '<path d="M12 3 2 20h20L12 3zm0 6v4m0 3v1"/>',
  bell: '<path d="M5 18h14l-2-3V9a5 5 0 0 0-10 0v6l-2 3zm5 2a2 2 0 0 0 4 0"/>',
  export: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v5h16v-5"/>',
  logout: '<path d="M10 4H4v16h6m3-8h8m-4-4 4 4-4 4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  chat: '<path d="M21 11a8 8 0 0 1-8 8h-3l-6 3v-6a8 8 0 1 1 17-5Z"/><path d="M9 11h6"/>',
  clipboard: '<path d="M8 5H4v16h16V5h-4m-8-2h8v5H8zm0 10h8m-8 4h5"/>',
  link: '<path d="m10 14 4-4m-7 7-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 8a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1" transform="translate(1 1) scale(.9)"/>'
};

export const e = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
export const ic = (name, size = 20) => '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (glyphs[name] || glyphs.box) + '</svg>';
export const money = value => new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2, minimumFractionDigits:0 }).format(value || 0);
export const count = value => new Intl.NumberFormat('en-IN').format(value || 0);
export const fmt = value => value ? new Intl.DateTimeFormat('en-IN', { day:'numeric', month:'short', timeZone:'Asia/Kolkata' }).format(new Date(value)) : '—';
export const stamp = value => value ? new Intl.DateTimeFormat('en-IN', { day:'numeric', month:'short', hour:'numeric', minute:'2-digit', timeZone:'Asia/Kolkata' }).format(new Date(value)) : '—';
export const currentMonth = () => new Intl.DateTimeFormat('en-CA', { year:'numeric', month:'2-digit', timeZone:'Asia/Kolkata' }).format(new Date());
export const localDay = (value = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Kolkata' }).format(new Date(value));
export const href = (slug = '') => '#/' + slug;
export const mark = (light = false) => '<a class="brand' + (light ? ' brand--light' : '') + '" href="#/" aria-label="ShipNest home"><span class="brand-mark">' + ic('box', 22) + '</span><span>Ship<span class="brand-nest">Nest</span></span></a>';
export const btn = (label, route, style = 'primary', icon = '') => '<a class="btn btn-' + style + '" href="#/' + route + '">' + (icon ? ic(icon, 16) : '') + e(label) + '</a>';
export const action = (label, command, id = '', style = 'secondary', icon = '') => '<button class="btn btn-' + style + '" type="button" data-do="' + e(command) + '" data-id="' + e(id) + '">' + (icon ? ic(icon, 17) : '') + e(label) + '</button>';
export const pair = (key, value) => '<div class="detail-pair"><span>' + e(key) + '</span><strong>' + e(value === '' || value == null ? '—' : value) + '</strong></div>';
export const empty = (title, explanation, button = '') => '<div class="empty"><span>' + ic('box', 24) + '</span><h3>' + e(title) + '</h3><p>' + e(explanation) + '</p>' + button + '</div>';
export const stock = p => p.onHand - p.reserved - p.damaged - p.quarantined;
export const safeUrl = value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? e(url.href) : ''; }
  catch { return ''; }
};

export function badge(value) {
  const color = /delivered|^received|approved|resellable|^closed|^paid|reconciled/i.test(value) ? 'green'
    : /exception|discrepancy|damaged|rejected|suspend|overdue|low stock|cancelled/i.test(value) ? 'red'
    : /pending|picking|confirmed|hold|unpaid|ready|action required|inspection/i.test(value) ? 'orange'
    : /shipped|transit|delivery|packed|label/i.test(value) ? 'blue' : 'gray';
  return '<span class="badge badge-' + color + '">' + e(value === '' || value == null ? '—' : value) + '</span>';
}

export function field(label, name, options = {}) {
  const { value = '', type = 'text', choices, required = false, placeholder = '', min, max, step, hint = '', checked = false, disabled = false, wide = false } = options;
  const common = ' name="' + e(name) + '"' + (required ? ' required' : '') + (disabled ? ' disabled' : '');
  if (type === 'checkbox') return '<label class="check-field' + (wide ? ' span-all' : '') + '"><input type="checkbox"' + common + (checked ? ' checked' : '') + '><span>' + e(label) + '</span></label>';
  let control;
  if (choices) control = '<select' + common + '>' + choices.map(item => {
    const [key, text] = Array.isArray(item) ? item : [item, item];
    return '<option value="' + e(key) + '"' + (String(key) === String(value) ? ' selected' : '') + '>' + e(text) + '</option>';
  }).join('') + '</select>';
  else if (type === 'textarea') control = '<textarea' + common + ' placeholder="' + e(placeholder) + '" rows="3">' + e(value) + '</textarea>';
  else control = '<input type="' + e(type) + '"' + common + (type === 'file' ? ' accept=".csv,text/csv"' : ' value="' + e(value) + '"') + (placeholder ? ' placeholder="' + e(placeholder) + '"' : '') + (min != null ? ' min="' + e(min) + '"' : '') + (max != null ? ' max="' + e(max) + '"' : '') + (step != null ? ' step="' + e(step) + '"' : '') + (name === 'pin' ? ' inputmode="numeric" pattern="[0-9]{6}" maxlength="6"' : '') + '>';
  return '<label class="field' + (wide ? ' span-all' : '') + '"><span>' + e(label) + (required ? ' <span class="required">*</span>' : '') + '</span>' + control + (hint ? '<small>' + e(hint) + '</small>' : '') + '</label>';
}

export function form(name, fields, label, extra = '') {
  return '<form data-form="' + e(name) + '" class="data-form">' + extra + '<div class="fields">' + fields + '</div><p class="form-error" role="alert" hidden></p><div class="form-buttons"><button class="btn btn-primary" type="submit">' + e(label) + '</button></div></form>';
}

export function table(headers, rows, fallback, className = '') {
  if (!rows.length) return fallback;
  return '<div class="table-scroll"><table class="data-table ' + className + '"><thead><tr>' + headers.map(head => '<th scope="col">' + e(head) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}
