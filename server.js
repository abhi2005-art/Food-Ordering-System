const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const WEEK = 7 * 24 * 60 * 60 * 1000;
const DELIVERY_FEE = 40;
const FREE_DELIVERY_OVER = 499;
const TAX_RATE = 0.05;

app.disable('x-powered-by');
app.use(express.json({ limit: '300kb' }));

// Browsers cannot send JSON cross-site without permission, so this blocks forged form posts.
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && !req.is('application/json')) return fail(res, 415, 'Send JSON.');
  next();
});

/* ---------- helpers ---------- */
function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v) => /^[6-9]\d{9}$/.test(v);

function cookie(req, name) {
  const match = (req.headers.cookie || '').split('; ').find((c) => c.startsWith(name + '='));
  return match ? match.slice(name.length + 1) : '';
}

function startSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(token, userId, Date.now() + WEEK);
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', maxAge: WEEK, secure: process.env.NODE_ENV === 'production' });
}

app.use('/api', (req, res, next) => {
  req.user = db.prepare(`SELECT u.id, u.name, u.email, u.is_admin FROM sessions s
    JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?`).get(cookie(req, 'sid'), Date.now());
  next();
});

const signedIn = (req, res, next) => (req.user ? next() : fail(res, 401, 'Please sign in first.'));
const adminOnly = (req, res, next) => (req.user?.is_admin ? next() : fail(res, 403, 'Admins only.'));

/* ---------- accounts ---------- */
const attempts = new Map(); // simple brute-force protection
function throttle(req, res, next) {
  const now = Date.now();
  const recent = (attempts.get(req.ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  if (recent.length >= 20) return fail(res, 429, 'Too many attempts. Try again in 15 minutes.');
  attempts.set(req.ip, [...recent, now]);
  next();
}

app.post('/api/signup', throttle, async (req, res) => {
  const name = text(req.body.name, 60);
  const email = text(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name) return fail(res, 400, 'Enter your name.');
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address.');
  if (password.length < 8 || Buffer.byteLength(password) > 72) return fail(res, 400, 'Password must be 8 to 72 characters.');
  const hash = await bcrypt.hash(password, 10);
  try {
    const { lastInsertRowid } = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)').run(name, email, hash);
    startSession(res, lastInsertRowid);
    res.status(201).json({ name, email, is_admin: 0 });
  } catch (err) {
    if (/UNIQUE/.test(err.message)) return fail(res, 409, 'An account with this email already exists.');
    throw err;
  }
});

app.post('/api/signin', throttle, async (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(text(req.body.email, 120).toLowerCase());
  const ok = user && (await bcrypt.compare(String(req.body.password || ''), user.password_hash));
  if (!ok) return fail(res, 401, 'Wrong email or password.');
  startSession(res, user.id);
  res.json({ name: user.name, email: user.email, is_admin: user.is_admin });
});

app.post('/api/signout', (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(cookie(req, 'sid'));
  res.clearCookie('sid').json({ ok: true });
});

app.get('/api/me', (req, res) => res.json(req.user || null));

/* ---------- menu ---------- */
const ITEM_SELECT = `SELECT m.*, r.name AS restaurant, r.category FROM menu_items m
  JOIN restaurants r ON r.id = m.restaurant_id`;

app.get('/api/restaurants', (req, res) => {
  const category = text(req.query.category, 20);
  const q = `%${text(req.query.q, 60)}%`;
  res.json(db.prepare(`SELECT * FROM restaurants r WHERE (? = '' OR category = ?)
    AND (name LIKE ? OR cuisines LIKE ? OR area LIKE ?
      OR EXISTS (SELECT 1 FROM menu_items m WHERE m.restaurant_id = r.id AND m.available = 1 AND m.name LIKE ?))
    ORDER BY rating DESC`).all(category, category, q, q, q, q));
});

app.get('/api/restaurants/:id', (req, res) => {
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(Number(req.params.id) || 0);
  if (!restaurant) return fail(res, 404, 'Restaurant not found.');
  const items = db.prepare(`${ITEM_SELECT} WHERE m.restaurant_id = ? AND m.available = 1 ORDER BY m.id`).all(restaurant.id);
  res.json({ ...restaurant, items });
});

app.get('/api/menu', (req, res) => res.json(db.prepare(`${ITEM_SELECT} WHERE m.available = 1 ORDER BY m.id`).all()));

// XML version of the menu (validates against foodMenuSchema.xsd, styled by foodMenuTransform.xsl)
app.get('/menu.xml', (req, res) => {
  const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const groups = Object.groupBy(db.prepare(`${ITEM_SELECT} WHERE m.available = 1 ORDER BY r.category, m.id`).all(), (i) => i.category);
  const body = Object.entries(groups).map(([name, items]) => `<category name="${esc(name)}">${items.map((i) =>
    `<item><name>${esc(i.name)}</name><description>${esc(i.description)}</description><price>${i.price}</price></item>`).join('')}</category>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/foodMenuTransform.xsl"?>
<foodMenu xmlns="http://www.example.com/foodmenu"><menu>${body}</menu></foodMenu>`);
});

/* ---------- pricing and orders ---------- */
// Prices always come from the database, never from the browser.
function priceCart(lines) {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 50) return null;
  const find = db.prepare(`SELECT m.id, m.name, m.price, m.image, m.restaurant_id, r.name AS restaurant, r.offer_pct, r.offer_max
    FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id WHERE m.id = ? AND m.available = 1`);
  const items = [];
  const perRestaurant = new Map();
  const seen = new Set();
  for (const line of lines) {
    const id = Number(line?.id);
    const qty = Number(line?.qty);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 20 || seen.has(id)) return null;
    seen.add(id);
    const item = find.get(id);
    if (!item) return null;
    items.push({ ...item, qty });
    const group = perRestaurant.get(item.restaurant_id) || { sum: 0, pct: item.offer_pct, max: item.offer_max };
    group.sum += item.price * qty;
    perRestaurant.set(item.restaurant_id, group);
  }
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = [...perRestaurant.values()].reduce((s, g) => s + Math.min(Math.round((g.sum * g.pct) / 100), g.max), 0);
  const delivery_fee = subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
  const tax = Math.round((subtotal - discount) * TAX_RATE);
  return { items, subtotal, discount, delivery_fee, tax, total: subtotal - discount + delivery_fee + tax };
}

app.post('/api/quote', (req, res) => {
  const quote = priceCart(req.body.items);
  return quote ? res.json(quote) : fail(res, 400, 'Your cart has an item that is no longer available.');
});

app.post('/api/orders', signedIn, (req, res) => {
  const b = req.body;
  const d = { name: text(b.name, 60), phone: text(b.phone, 10), address: text(b.address, 300), city: text(b.city, 60),
    pincode: text(b.pincode, 6), instructions: text(b.instructions, 300) };
  if (!d.name || !d.address || !d.city) return fail(res, 400, 'Fill in your name, address and city.');
  if (!isPhone(d.phone)) return fail(res, 400, 'Enter a valid 10-digit mobile number.');
  if (!/^[1-9]\d{5}$/.test(d.pincode)) return fail(res, 400, 'Enter a valid 6-digit PIN code.');
  const doodle = typeof b.doodle === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(b.doodle) ? b.doodle : '';
  const quote = priceCart(b.items);
  if (!quote) return fail(res, 400, 'Your cart is empty or has an unavailable item.');

  db.exec('BEGIN');
  try {
    const { lastInsertRowid: id } = db.prepare(`INSERT INTO orders
      (user_id,name,phone,address,city,pincode,instructions,doodle,subtotal,discount,delivery_fee,tax,total)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.user.id, d.name, d.phone, d.address, d.city, d.pincode,
      d.instructions, doodle, quote.subtotal, quote.discount, quote.delivery_fee, quote.tax, quote.total);
    const add = db.prepare('INSERT INTO order_items (order_id,item_id,name,price,qty) VALUES (?,?,?,?,?)');
    for (const i of quote.items) add.run(id, i.id, i.name, i.price, i.qty);
    db.exec('COMMIT');
    res.status(201).json({ id: Number(id), total: quote.total });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});

const withItems = (orders) => orders.map((o) => ({ ...o,
  items: db.prepare('SELECT name, price, qty FROM order_items WHERE order_id = ?').all(o.id) }));

app.get('/api/orders', signedIn, (req, res) =>
  res.json(withItems(db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id))));

app.post('/api/orders/:id/cancel', signedIn, (req, res) => {
  const { changes } = db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND user_id = ? AND status = 'placed'")
    .run(Number(req.params.id) || 0, req.user.id);
  return changes ? res.json({ ok: true }) : fail(res, 409, 'This order can no longer be cancelled.');
});

/* ---------- table booking ---------- */
app.post('/api/bookings', signedIn, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE id = ?").get(Number(req.body.restaurant_id) || 0);
  const date = text(req.body.date, 10);
  const time = text(req.body.time, 5);
  const guests = Number(req.body.guests);
  const phone = text(req.body.phone, 10);
  if (!restaurant) return fail(res, 400, 'Choose a restaurant.');
  const when = new Date(`${date}T${time}:00+05:30`); // restaurants are in India
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time) || !(when > new Date())) return fail(res, 400, 'Pick a future date and time.');
  if (time < '11:00' || time > '22:30') return fail(res, 400, 'Bookings are open from 11:00 to 22:30.');
  if (!Number.isInteger(guests) || guests < 1 || guests > 12) return fail(res, 400, 'Guests must be 1 to 12.');
  if (!isPhone(phone)) return fail(res, 400, 'Enter a valid 10-digit mobile number.');
  db.prepare('INSERT INTO bookings (user_id,restaurant_id,date,time,guests,phone) VALUES (?,?,?,?,?,?)')
    .run(req.user.id, restaurant.id, date, time, guests, phone);
  res.status(201).json({ ok: true });
});

const BOOKINGS = `SELECT b.*, r.name AS restaurant, u.name AS customer FROM bookings b
  JOIN restaurants r ON r.id = b.restaurant_id JOIN users u ON u.id = b.user_id`;

app.get('/api/bookings', signedIn, (req, res) =>
  res.json(db.prepare(`${BOOKINGS} WHERE b.user_id = ? ORDER BY b.date DESC, b.time DESC`).all(req.user.id)));

app.post('/api/bookings/:id/cancel', signedIn, (req, res) => {
  const { changes } = db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND user_id = ?")
    .run(Number(req.params.id) || 0, req.user.id);
  return changes ? res.json({ ok: true }) : fail(res, 404, 'Booking not found.');
});

/* ---------- contact form ---------- */
app.post('/api/contact', throttle, (req, res) => {
  const name = text(req.body.name, 60);
  const email = text(req.body.email, 120);
  const phone = text(req.body.phone, 10);
  const message = text(req.body.message, 1000);
  if (!name || !message) return fail(res, 400, 'All fields are required.');
  if (!isEmail(email) || !isPhone(phone)) return fail(res, 400, 'Invalid email or phone number.');
  db.prepare('INSERT INTO messages (name,email,phone,message) VALUES (?,?,?,?)').run(name, email, phone, message);
  res.status(201).json({ ok: true });
});

/* ---------- admin ---------- */
app.get('/api/admin/overview', adminOnly, (req, res) => {
  res.json({
    stats: db.prepare(`SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS sales FROM orders`).get(),
    orders: withItems(db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 100').all()),
    bookings: db.prepare(`${BOOKINGS} ORDER BY b.date DESC, b.time DESC LIMIT 100`).all(),
    messages: db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 100').all(),
    items: db.prepare(`${ITEM_SELECT} ORDER BY r.name, m.name`).all(),
    restaurants: db.prepare('SELECT id, name FROM restaurants ORDER BY name').all(),
  });
});

app.post('/api/admin/orders/:id/status', adminOnly, (req, res) => {
  const status = text(req.body.status, 20);
  if (!['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'].includes(status)) return fail(res, 400, 'Bad status.');
  const { changes } = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, Number(req.params.id) || 0);
  return changes ? res.json({ ok: true }) : fail(res, 404, 'Order not found.');
});

app.post('/api/admin/items', adminOnly, (req, res) => {
  const restaurant = db.prepare('SELECT id, image FROM restaurants WHERE id = ?').get(Number(req.body.restaurant_id) || 0);
  const name = text(req.body.name, 80);
  const description = text(req.body.description, 300);
  const price = Number(req.body.price);
  if (!restaurant || !name || !description || !Number.isInteger(price) || price < 1 || price > 10000) return fail(res, 400, 'Fill in every field with a whole-rupee price.');
  db.prepare('INSERT INTO menu_items (restaurant_id,name,description,price,image,veg) VALUES (?,?,?,?,?,?)')
    .run(restaurant.id, name, description, price, restaurant.image, req.body.veg ? 1 : 0);
  res.status(201).json({ ok: true });
});

app.post('/api/admin/items/:id', adminOnly, (req, res) => {
  const price = Number(req.body.price);
  if (!Number.isInteger(price) || price < 1 || price > 10000) return fail(res, 400, 'Price must be a whole number of rupees.');
  const { changes } = db.prepare('UPDATE menu_items SET price = ?, available = ? WHERE id = ?')
    .run(price, req.body.available ? 1 : 0, Number(req.params.id) || 0);
  return changes ? res.json({ ok: true }) : fail(res, 404, 'Item not found.');
});

/* ---------- website ---------- */
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use('/api', (req, res) => fail(res, 404, 'Not found.'));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));
app.use((err, req, res, next) => {
  if (err.status && err.status < 500) return fail(res, err.status, 'Bad request.');
  console.error(err);
  fail(res, 500, 'Something went wrong on the server.');
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Fresh Fare running at http://localhost:${PORT}`));
}
module.exports = app;
