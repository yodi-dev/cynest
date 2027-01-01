import { createRouter, createWebHistory } from 'vue-router'
import { checkSession } from '@/composables/useAuth'
import { isAdminPath, trackPageView, trackViewContent } from '@/lib/metaPixel'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash, behavior: 'smooth' } : { top: 0 }),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/PublicLayout.vue'),
      children: [
        { path: '', name: 'home', component: () => import('@/views/public/HomeView.vue') },
        { path: 'katalog/:slug?', name: 'catalog', component: () => import('@/views/public/CatalogView.vue') },
        { path: 'custom', name: 'custom', component: () => import('@/views/public/CustomOrderView.vue') },
        { path: 'tentang', name: 'about', component: () => import('@/views/public/AboutView.vue') },
      ],
    },
    { path: '/admin/login', name: 'admin-login', component: () => import('@/views/admin/LoginView.vue'), meta: { admin: true } },
    {
      path: '/admin/order/:id/cetak',
      name: 'admin-order-print',
      component: () => import('@/views/admin/OrderPrintView.vue'),
      meta: { admin: true, requiresAuth: true },
    },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { admin: true, requiresAuth: true },
      children: [
        { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/DashboardView.vue') },
        { path: 'order', name: 'admin-orders', component: () => import('@/views/admin/OrdersView.vue') },
        { path: 'order/:id', name: 'admin-order-detail', component: () => import('@/views/admin/OrderDetailView.vue') },
        { path: 'katalog', name: 'admin-catalog', component: () => import('@/views/admin/CatalogAdminView.vue') },
        { path: 'keuangan', name: 'admin-finance', component: () => import('@/views/admin/FinanceView.vue') },
        { path: 'konten', name: 'admin-content', component: () => import('@/views/admin/ContentView.vue') },
        { path: 'pengaturan', name: 'admin-settings', component: () => import('@/views/admin/SettingsView.vue') },
        { path: 'kalkulator', name: 'admin-calculator', component: () => import('@/views/admin/PricingCalculatorView.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.requiresAuth && !(await checkSession())) {
    return { name: 'admin-login', query: { next: to.fullPath } }
  }
})

router.afterEach((to, from, failure) => {
  if (failure) return
  if (to.meta.admin || isAdminPath(to.path)) return
  trackPageView()
  if (to.name === 'catalog' && !to.params.slug && from.name !== 'catalog') {
    trackViewContent({ content_name: 'Katalog Produk', content_type: 'product_group' })
  }
})
