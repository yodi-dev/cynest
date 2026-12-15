-- Metode pembayaran yang bisa dikelola dari Pengaturan
CREATE TABLE IF NOT EXISTS payment_methods (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'bank',        -- bank | ewallet | qris | cash | other
  account_info TEXT NOT NULL DEFAULT '',    -- detail rekening/nomor; tampil di invoice bila diisi
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO payment_methods (id, name, type, account_info, is_active, sort_order, created_at, updated_at) VALUES
  ('pm-bri',  'Transfer BRI', 'bank',  COALESCE((SELECT value FROM studio_settings WHERE key = 'payment_bank_info'), ''), 1, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ('pm-bca',  'Transfer BCA', 'bank',  '', 1, 1, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ('pm-qris', 'QRIS',         'qris',  '', 1, 2, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ('pm-cash', 'Cash',         'cash',  '', 1, 3, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now'));
