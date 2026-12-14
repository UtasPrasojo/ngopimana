import { createRouter, createWebHistory } from 'vue-router'
import { adminGuard, submissionGuard } from './guards'
export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/',
      component: () => import('../layouts/PublicLayout.vue'),
      children: [
        { path: '', component: () => import('../pages/BattlePage.vue') },
        { path: 'leaderboard', component: () => import('../pages/LeaderboardPage.vue') },
        { path: 'explore', component: () => import('../pages/ExplorePage.vue') },
        { path: 'cafes/:slug', component: () => import('../pages/CafeDetailPage.vue') },
        { path: 'account', component: () => import('../pages/AccountPage.vue') },
        { path: 'suggest', component: () => import('../pages/SuggestPage.vue') },
        { path: 'about', component: () => import('../pages/AboutPage.vue') },
        { path: 'admin/login', component: () => import('../pages/admin/LoginPage.vue') },
        { path: ':pathMatch(.*)*', component: () => import('../pages/NotFoundPage.vue') },
      ],
    },
    {
      path: '/admin',
      component: () => import('../layouts/AdminLayout.vue'),
      children: [
        { path: '', component: () => import('../pages/admin/DashboardPage.vue') },
        { path: 'cafes', component: () => import('../pages/admin/CafesPage.vue') },
        { path: 'submissions', component: () => import('../pages/admin/SubmissionsPage.vue') },
      ],
    },
  ],
})
router.beforeEach(async (to) => {
  if (to.path === '/suggest') return submissionGuard()
  if (to.path.startsWith('/admin') && to.path != '/admin/login') return adminGuard()
})
router.afterEach((to) => {
  document.title = `${to.path === '/' ? 'Temukan jodoh ngopimu.' : (to.path.split('/').filter(Boolean).pop()?.replaceAll('-', ' ') ?? 'Discover')} — Ngopi Mana`
})
