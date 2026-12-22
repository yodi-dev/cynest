import { Hono } from 'hono'
import type { AppContext } from './env'
import { adminGuard } from './lib/guard'
import { ValidationError } from './lib/validate'
import { adminMediaRoutes } from './routes/admin/media'
import { authRoutes } from './routes/admin/auth'
import { categoryRoutes } from './routes/admin/categories'
import { orderRoutes } from './routes/admin/orders'
import { paymentMethodRoutes } from './routes/admin/paymentMethods'
import { pricingRoutes } from './routes/admin/pricing'
import { productRoutes } from './routes/admin/products'
import { settingsRoutes } from './routes/admin/settings'
import { transactionRoutes } from './routes/admin/transactions'
import { mediaRoutes } from './routes/media'
import { publicRoutes } from './routes/public'

export const app = new Hono<AppContext>().basePath('/api')

app.use('/admin/*', adminGuard)
app.route('/admin', authRoutes)
app.route('/admin/settings', settingsRoutes)
app.route('/admin/categories', categoryRoutes)
app.route('/admin/products', productRoutes)
app.route('/admin/orders', orderRoutes)
app.route('/admin/payment-methods', paymentMethodRoutes)
app.route('/admin/pricing', pricingRoutes)
app.route('/admin/transactions', transactionRoutes)
app.route('/admin/media', adminMediaRoutes)
app.route('/public', publicRoutes)
app.route('/media', mediaRoutes)

app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Endpoint tidak ditemukan' } }, 404))
app.onError((err, c) => {
  if (err instanceof ValidationError) {
    return c.json({ error: { code: 'validation', message: err.message, field: err.field } }, 422)
  }
  console.error(err)
  return c.json({ error: { code: 'internal', message: 'Terjadi kesalahan server' } }, 500)
})
