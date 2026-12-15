-- Tambah kolom alamat pengiriman & ongkos kirim untuk Invoice dan Resi Pengiriman
ALTER TABLE orders ADD COLUMN customer_address TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN shipping_cost INTEGER NOT NULL DEFAULT 0;
