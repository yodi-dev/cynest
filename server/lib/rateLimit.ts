/** Fixed-window rate limit di tabel D1 `rate_limits`. Return true bila masih diizinkan. */
export async function rateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSec: number,
  now = Date.now(),
): Promise<boolean> {
  const nowSec = Math.floor(now / 1000)
  const row = await db.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(key).first<{
    count: number
    window_start: number
  }>()
  if (!row || nowSec - row.window_start >= windowSec) {
    await db
      .prepare('INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start')
      .bind(key, nowSec)
      .run()
    return true
  }
  if (row.count >= limit) return false
  await db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').bind(key).run()
  return true
}
