import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openStore, seed, identifier, passwordHash, passwordMatches, fail, now } from './store.mjs';
import { clean, contact, runAction, workspace } from './workflows.mjs';

const root = new URL('./public/', import.meta.url);
const store = openStore(process.env.SHIPNEST_DB || fileURLToPath(new URL('./shipnest.sqlite', import.meta.url)));
const { db, get, list, put, transaction } = store;
seed(store);
const hosts = new Set(['127.0.0.1', 'localhost', '[::1]']);
const allowedHost = host => hosts.has(host) || host.endsWith('.onrender.com');
const hash = value => createHash('sha256').update(value).digest('hex');

const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.ico': 'image/x-icon'
};

function headers(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'");
  res.setHeader('Cache-Control', 'no-store');
}

function json(res, value, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

async function payload(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) fail('Send a JSON request.', 415);
  let size = 0;
  const buffers = [];
  for await (const part of req) {
    size += part.length;
    if (size > 650000) fail('Upload is too large.', 413);
    buffers.push(part);
  }
  try {
    const parsed = JSON.parse(Buffer.concat(buffers).toString());
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch { /* The response below handles malformed JSON. */ }
  fail('Request contains invalid JSON.');
}

function tokenFrom(req) {
  const pair = (req.headers.cookie || '').split(';').map(item => item.trim()).find(item => item.startsWith('shipnest_session='));
  return pair?.slice('shipnest_session='.length);
}

function current(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  return db.prepare('SELECT users.* FROM users JOIN sessions ON sessions.user_id=users.id WHERE sessions.hash=? AND sessions.expires>?')
    .get(hash(token), Date.now());
}

function setSession(req, res, id) {
  const token = randomBytes(32).toString('hex');
  const old = tokenFrom(req);
  db.prepare('DELETE FROM sessions WHERE expires<=? OR hash=?').run(Date.now(), old ? hash(old) : '');
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(token), id, Date.now() + 8 * 60 * 60 * 1000);
  res.setHeader('Set-Cookie', 'shipnest_session=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800');
}

const attempts = new Map();
function checkAttempts(key) {
  const window = Date.now() - 60_000;
  for (const [name, value] of attempts) if (value.time < window) attempts.delete(name);
  const attempt = attempts.get(key) ?? { count: 0, time: Date.now() };
  if (attempt.count >= 12) fail('Too many attempts. Try again in a minute.', 429);
  attempt.count++;
  attempts.set(key, attempt);
}

function pdfFor(invoice) {
  const plain = text => String(text ?? '').normalize('NFKD').replace(/[^ -~]/g, ' ').replace(/[\\()]/g, '\\$&');
  const amount = value => 'INR ' + value.toFixed(2);
  const chargeText = item => item.type.slice(0, 24).padEnd(25) + item.reference.slice(0, 29).padEnd(31) + amount(item.amount);
  const chunks = [];
  const size = 34;
  for (let i = 0; i < invoice.lines.length; i += size) chunks.push(invoice.lines.slice(i, i + size));
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];
  const pages = [];
  for (const [index, items] of chunks.entries()) {
    const id = objects.length + 1;
    pages.push(id + ' 0 R');
    const lines = [
      ['ShipNest  /  Invoice', 22], ['Presentation sample - provisional charges', 11], [' ', 10],
      [invoice.id + ' | ' + invoice.status + ' | Period ' + invoice.period + ' | Due ' + invoice.due, 11],
      ['Bill to: ' + invoice.billingName, 11], [invoice.address || '', 10], [invoice.email || '', 10],
      [' ', 10], ['CHARGE                   REFERENCE                      AMOUNT', 10],
      ...items.map(item => [chargeText(item), 10]), [' ', 10],
      ...(index === chunks.length - 1 ? [['TOTAL  ' + amount(invoice.total), 13]] : []),
      ['Page ' + (index + 1) + ' of ' + chunks.length, 10]
    ];
    let y = 780;
    const stream = lines.map(([line, font]) => {
      const code = 'BT /F1 ' + font + ' Tf 45 ' + y + ' Td (' + plain(String(line).slice(0, 80)) + ') Tj ET';
      y -= font === 22 ? 30 : 15;
      return code;
    }).join('\n');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (id + 1) + ' 0 R >>');
    objects.push('<< /Length ' + Buffer.byteLength(stream) + ' >>\nstream\n' + stream + '\nendstream');
  }
  objects[1] = '<< /Type /Pages /Kids [ ' + pages.join(' ') + ' ] /Count ' + pages.length + ' >>';
  let output = '%PDF-1.4\n';
  const positions = [0];
  objects.forEach((obj, i) => {
    positions.push(Buffer.byteLength(output));
    output += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  const xref = Buffer.byteLength(output);
  output += 'xref\n0 ' + positions.length + '\n0000000000 65535 f \n' +
    positions.slice(1).map(pos => String(pos).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + positions.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(output);
}

async function handleRequest(req, res) {
  headers(res);
  try {
    const url = new URL(req.url, 'http://' + req.headers.host);
    if (!allowedHost(url.hostname)) fail('ShipNest is available on this device only.', 403);
    const path = url.pathname;
    if (req.method === 'POST') {
      if (req.headers.origin && req.headers.origin !== url.origin) fail('The request origin is invalid.', 403);
      const data = await payload(req);
      if (path === '/api/demo') {
        const demos = { seller: 'demo-seller', admin: 'demo-admin', other: 'demo-other' };
        if (!Object.hasOwn(demos, data.role)) fail('Choose a demo workspace.');
        setSession(req, res, demos[data.role]);
        return json(res, { role: data.role === 'admin' ? 'admin' : 'seller' });
      }
      if (path === '/api/signup') {
        checkAttempts('signup');
        const login = contact(data.contact);
        const name = clean(data.name, 100);
        const brand = clean(data.brand, 100);
        const passphrase = typeof data.passphrase === 'string' ? data.passphrase : '';
        if (!name || !brand) fail('Enter your name and brand name.');
        if (passphrase.length < 8 || passphrase.length > 128) fail('Use a demo passphrase of 8 to 128 characters.');
        if (data.agree !== true) fail('Acknowledge the pilot terms and privacy notice.');
        const id = identifier('USER');
        const sellerId = identifier('SEL');
        const password = passwordHash(passphrase);
        transaction(() => {
          if (db.prepare('SELECT id FROM users WHERE contact=?').get(login)) fail('This account already exists. Sign in instead.');
          put('sellers', {
            id: sellerId, brand, name, email: login.includes('@') ? login : '',
            phone: login.includes('@') ? '' : login, status: 'Draft', plan: 'starter',
            subscription: 'Pending', created: now(), accepted: now()
          });
          db.prepare('INSERT INTO users VALUES (?,?,?,?,?,?)').run(id, login, password, 'seller', sellerId, name);
        });
        setSession(req, res, id);
        return json(res, { role: 'seller' }, 201);
      }
      if (path === '/api/login') {
        checkAttempts('login');
        const login = contact(data.contact);
        const passphrase = data.passphrase;
        if (typeof passphrase !== 'string' || passphrase.length > 128) fail('Enter the account passphrase.');
        const user = db.prepare('SELECT * FROM users WHERE contact=?').get(login);
        if (!user?.password || !passwordMatches(passphrase, user.password)) fail('The contact or passphrase is incorrect.', 401);
        setSession(req, res, user.id);
        return json(res, { role: user.role });
      }
      if (path === '/api/logout') {
        const token = tokenFrom(req);
        if (token) db.prepare('DELETE FROM sessions WHERE hash=?').run(hash(token));
        res.setHeader('Set-Cookie', 'shipnest_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');
        return json(res, { ok: true });
      }
      if (path === '/api/contact') {
        checkAttempts('contact');
        const name = clean(data.name, 120), message = clean(data.message, 2000), city = clean(data.city, 120);
        if (!name || !message || !city) fail('Enter a name, city and message.');
        const reply = contact(data.contact);
        put('leads', { id: identifier('LEAD'), name, contact: reply, city, message, created: now() });
        return json(res, { saved: true }, 201);
      }
      if (path === '/api/action') {
        const user = current(req);
        if (!user) fail('Sign in to continue.', 401);
        return json(res, runAction(store, user, data));
      }
      fail('This action is unavailable.', 404);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') fail('Method not allowed.', 405);
    if (path === '/api/plans') return json(res, list('plans'));
    if (path === '/api/workspace') {
      const user = current(req);
      if (!user) fail('Sign in to open the workspace.', 401);
      return json(res, workspace(store, user));
    }
    if (path.startsWith('/api/invoices/')) {
      const user = current(req);
      if (!user) fail('Sign in to download this invoice.', 401);
      if (!['seller', 'admin', 'finance'].includes(user.role)) fail('This role cannot download invoices.', 403);
      const id = path.slice('/api/invoices/'.length);
      const invoice = get('invoices', id, user.role === 'seller' ? user.seller_id : undefined);
      if (!invoice) fail('Invoice not found.', 404);
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="' + invoice.id + '.pdf"' });
      return res.end(pdfFor(invoice));
    }
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!/^[a-zA-Z0-9_.-]+$/.test(file) || !Object.keys(contentTypes).some(type => file.endsWith(type))) fail('Page not found.', 404);
    const urlFile = new URL(file, root);
    let info;
    try { info = await stat(urlFile); } catch { fail('Page not found.', 404); }
    if (!info.isFile()) fail('Page not found.', 404);
    const extension = file.slice(file.lastIndexOf('.'));
    res.writeHead(200, { 'Content-Type': contentTypes[extension], 'Content-Length': info.size });
    res.end(req.method === 'HEAD' ? undefined : await readFile(urlFile));
  } catch (error) {
    if (!error.status) console.error(error);
    if (!res.headersSent) json(res, { error: error.status ? error.message : 'Something went wrong. Try again.' }, error.status ?? 500);
    else res.end();
  }
}

export { handleRequest };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || process.env.SHIPNEST_PORT || 4173);
  const server = createServer(handleRequest);
  server.on('error', error => {
    console.error('ShipNest could not start on 127.0.0.1:' + port + ' (' + error.code + ').');
    process.exitCode = 1;
  });
  server.listen(port, '0.0.0.0', () => {
    const url = 'http://127.0.0.1:' + server.address().port;
    console.log('ShipNest → ' + url);
    if (process.platform === 'darwin' && process.argv.includes('--open')) {
      spawn('/usr/bin/open', [url], { stdio: 'ignore' }).on('error', () => console.log('Open ' + url + ' in a browser.'));
    }
  });
}
