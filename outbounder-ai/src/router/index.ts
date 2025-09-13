import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// Layouts
import AppLayout from '@/layouts/AppLayout.vue'

// Views
import TestView from '@/views/TestView.vue'
import LoginView from '@/views/auth/LoginView.vue'
import SignupView from '@/views/auth/SignupView.vue'
import DashboardView from '@/views/DashboardView.vue'
import CompaniesTable from '@/views/companies/CompaniesTable.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Public routes
    {
      path: '/',
      name: 'test',
      component: TestView,
    },
    {
      path: '/auth/login',
      name: 'login',
      component: LoginView,
      meta: { requiresGuest: true }
    },
    {
      path: '/auth/signup',
      name: 'signup',
      component: SignupView,
      meta: { requiresGuest: true }
    },
    
    // Protected routes with layout
    {
      path: '/dashboard',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: DashboardView,
        }
      ]
    },
    {
      path: '/companies',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'companies',
          component: CompaniesTable,
        }
      ]
    },
    {
      path: '/people',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'people',
          component: () => import('@/views/people/PeopleTable.vue'),
        }
      ]
    },
    {
      path: '/knowledge',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'knowledge',
          component: () => import('@/views/knowledge/KnowledgeBase.vue'),
        }
      ]
    },
    {
      path: '/team',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'team',
          component: () => import('@/views/team/TeamManagement.vue'),
        }
      ]
    },
    {
      path: '/settings',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'settings',
          component: () => import('@/views/settings/WorkspaceSettings.vue'),
        }
      ]
    },
    
    // Redirects
    {
      path: '/login',
      redirect: '/auth/login'
    },
    {
      path: '/signup',
      redirect: '/auth/signup'
    }
  ],
})

// Navigation guards
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  
  // Initialize auth store if not already done
  if (authStore.loading) {
    await authStore.initialize()
  }

  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)

  if (requiresAuth && !authStore.isAuthenticated) {
    // Redirect to login if authentication is required
    next('/auth/login')
  } else if (requiresGuest && authStore.isAuthenticated) {
    // Redirect to dashboard if already authenticated
    next('/dashboard')
  } else {
    next()
  }
})

export default router
