import { createRouter, createWebHistory } from 'vue-router'
import { checkSession } from '@/composables/useAuth'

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
      ],
    },
    { path: '/admin/login', name: 'admin-login', component: () => import('@/views/admin/LoginView.vue'), meta: { admin: true } },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { admin: true, requiresAuth: true },
      children: [
        { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/DashboardView.vue') },
        { path: 'katalog', name: 'admin-catalog', component: () => import('@/views/admin/CatalogAdminView.vue') },
        { path: 'order', name: 'admin-orders', component: () => import('@/views/admin/PlaceholderView.vue'), props: { title: 'Order & Pipeline Produksi', note: 'Manajemen order hadir di Vertical Slice 3.' } },
        { path: 'keuangan', name: 'admin-finance', component: () => import('@/views/admin/PlaceholderView.vue'), props: { title: 'Keuangan', note: 'Arus kas, ringkasan bulanan, dan export CSV/JSON hadir di Vertical Slice 4.' } },
        { path: 'pengaturan', name: 'admin-settings', component: () => import('@/views/admin/SettingsView.vue') },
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
