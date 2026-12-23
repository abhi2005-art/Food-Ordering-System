PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_admin      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS restaurants (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  name      TEXT NOT NULL UNIQUE,
  category  TEXT NOT NULL CHECK (category IN ('pizza','burger','icecream')),
  image     TEXT NOT NULL,
  cuisines  TEXT NOT NULL,
  area      TEXT NOT NULL,
  rating    REAL NOT NULL,
  offer_pct INTEGER NOT NULL DEFAULT 0,
  offer_max INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS menu_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  name          TEXT NOT NULL,
  description   TEXT NOT NULL,
  nutrition     TEXT NOT NULL DEFAULT '',
  price         INTEGER NOT NULL CHECK (price > 0),
  image         TEXT NOT NULL,
  veg           INTEGER NOT NULL DEFAULT 1,
  rating        REAL NOT NULL DEFAULT 4.0,
  available     INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (date('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  name         TEXT NOT NULL,
  phone        TEXT NOT NULL,
  address      TEXT NOT NULL,
  city         TEXT NOT NULL,
  pincode      TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  doodle       TEXT NOT NULL DEFAULT '',
  subtotal     INTEGER NOT NULL,
  discount     INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL,
  tax          INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'placed'
               CHECK (status IN ('placed','preparing','out_for_delivery','delivered','cancelled')),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Name and price are copied so old orders stay correct after menu changes.
CREATE TABLE IF NOT EXISTS order_items (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id  INTEGER NOT NULL REFERENCES menu_items(id),
  name     TEXT NOT NULL,
  price    INTEGER NOT NULL,
  qty      INTEGER NOT NULL CHECK (qty > 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id),
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  date          TEXT NOT NULL,
  time          TEXT NOT NULL,
  guests        INTEGER NOT NULL,
  phone         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','cancelled'))
);

CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  phone      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
