-- Modul Kalkulator Harga: master bahan, master mesin/operasional, dan riwayat kalkulasi
CREATE TABLE IF NOT EXISTS pricing_materials (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'unit' CHECK (mode IN ('unit', 'sheet', 'total')),
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  unit_label TEXT NOT NULL DEFAULT 'pcs',
  sheet_width REAL,
  sheet_height REAL,
  sheet_yield INTEGER,
  waste_percent REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pricing_machines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'per_minute' CHECK (mode IN ('per_minute', 'per_hour', 'per_unit', 'flat')),
  rate INTEGER NOT NULL DEFAULT 0 CHECK (rate >= 0),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS price_calculations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  pricing_mode TEXT NOT NULL DEFAULT 'margin' CHECK (pricing_mode IN ('margin', 'markup')),
  target_percent REAL NOT NULL DEFAULT 40,
  rounding_step INTEGER NOT NULL DEFAULT 500,
  design_cost_in_margin INTEGER NOT NULL DEFAULT 1,
  override_unit_price INTEGER,
  items_json TEXT NOT NULL DEFAULT '{}',
  total_cost INTEGER NOT NULL DEFAULT 0,
  unit_cost INTEGER NOT NULL DEFAULT 0,
  recommended_unit_price INTEGER NOT NULL DEFAULT 0,
  total_revenue INTEGER NOT NULL DEFAULT 0,
  estimated_profit INTEGER NOT NULL DEFAULT 0,
  actual_margin_percent REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pricing_materials_name ON pricing_materials(name);
CREATE INDEX IF NOT EXISTS idx_pricing_machines_name ON pricing_machines(name);
CREATE INDEX IF NOT EXISTS idx_price_calculations_updated ON price_calculations(updated_at DESC);
