const { test, before, after } = require('node:test');
const assert = require('node:assert');
process.env.DB_FILE = ':memory:';
const app = require('../server');
const db = require('../db');

let server, base, cookie = '';
before(() => new Promise((done) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; done(); }); }));
after(() => server.close());

async function call(url, body, jar = cookie) {
  const res = await fetch(base + url, body === undefined ? { headers: { cookie: jar } }
    : { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: jar }, body: JSON.stringify(body) });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, data: type.includes('json') ? await res.json() : await res.text(), set: res.headers.get('set-cookie') };
}
const address = { name: 'Test', phone: '9876543210', address: '1 Main Road', city: 'Bengaluru', pincode: '560029' };

test('menu, search and XML', async () => {
  assert.equal((await call('/api/restaurants')).data.length, 13);
  assert.equal((await call('/api/restaurants?q=ramen')).data[0].name, 'Pasta Street');
  assert.match((await call('/menu.xml')).data, /<foodMenu/);
  assert.equal((await call('/api/restaurants/999')).status, 404);
});

test('every image in the database exists', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  for (const { image } of db.prepare('SELECT image FROM restaurants UNION SELECT image FROM menu_items').all()) {
    assert.ok(fs.existsSync(path.join(__dirname, '../public/images', image)), image);
  }
});

test('accounts', async () => {
  const user = { name: 'Test', email: 'a@b.com', password: 'password123' };
  const made = await call('/api/signup', user);
  assert.equal(made.status, 201);
  cookie = made.set.split(';')[0];
  assert.equal((await call('/api/signup', user)).status, 409);
  assert.equal((await call('/api/signin', { ...user, password: 'wrongpass' })).status, 401);
  assert.equal((await call('/api/me')).data.email, 'a@b.com');
});

test('server prices the order and ignores browser prices', async () => {
  assert.equal((await call('/api/orders', { ...address, items: [{ id: 1, qty: 1 }] }, '')).status, 401);
  const made = await call('/api/orders', { ...address, items: [{ id: 1, qty: 2, price: 1 }], total: 1 });
  assert.equal(made.status, 201);
  assert.equal(made.data.total, 672); // 760 - 120 offer + 0 delivery + 32 GST
  assert.equal((await call('/api/orders', { ...address, items: [{ id: 1, qty: -1 }] })).status, 400);
  assert.equal((await call('/api/orders')).data.length, 1);
  assert.equal((await call(`/api/orders/${made.data.id}/cancel`, {})).status, 200);
});

test('booking and contact validation', async () => {
  const booking = { restaurant_id: 1, date: '2099-01-01', time: '19:00', guests: 2, phone: '9876543210' };
  assert.equal((await call('/api/bookings', booking)).status, 201);
  assert.equal((await call('/api/bookings', { ...booking, date: '2000-01-01' })).status, 400);
  assert.equal((await call('/api/contact', { name: 'A', email: 'bad', phone: '1', message: 'hi' })).status, 400);
});

test('admin area is protected', async () => {
  assert.equal((await call('/api/admin/overview')).status, 403);
  db.prepare('UPDATE users SET is_admin = 1').run();
  assert.equal((await call('/api/admin/overview')).status, 200);
});
