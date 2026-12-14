-- Cynest Creative Studio — skema awal (D1 / SQLite)
CREATE TABLE IF NOT EXISTS studio_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  lead_time_label TEXT NOT NULL DEFAULT '',
  min_order_label TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  specs_json TEXT NOT NULL DEFAULT '[]',
  price_min INTEGER NOT NULL DEFAULT 0,
  price_max INTEGER,
  price_unit TEXT NOT NULL DEFAULT 'pcs',
  material TEXT NOT NULL DEFAULT '',
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  min_order_qty INTEGER NOT NULL DEFAULT 1,
  images_json TEXT NOT NULL DEFAULT '[]',
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  order_type TEXT NOT NULL CHECK (order_type IN ('catalog', 'custom')),
  customer_name TEXT NOT NULL,
  customer_whatsapp TEXT NOT NULL,
  title TEXT NOT NULL,
  material_pref TEXT NOT NULL DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 1,
  deadline_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  reference_image_url TEXT,
  estimated_min INTEGER NOT NULL DEFAULT 0,
  estimated_max INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER,
  production_status TEXT NOT NULL DEFAULT 'baru'
    CHECK (production_status IN ('baru', 'desain_acc', 'produksi', 'selesai', 'batal')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'dp', 'paid')),
  paid_amount INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_min INTEGER NOT NULL DEFAULT 0,
  unit_price_max INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  description TEXT NOT NULL DEFAULT '',
  transaction_date TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'transfer',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_categories_sort ON categories(deleted_at, sort_order);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active, deleted_at, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(production_status, deleted_at, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status, deleted_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date, type, deleted_at);
CREATE INDEX IF NOT EXISTS idx_transactions_order ON transactions(order_id, deleted_at);
