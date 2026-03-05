import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // --- Auth (Public) ---
    {
      path: '/auth/login',
      name: 'login',
      component: () => import('@/pages/auth/LoginPage.vue'),
      meta: { layout: 'auth', guest: true },
    },
    {
      path: '/auth/register',
      name: 'register',
      component: () => import('@/pages/auth/RegisterPage.vue'),
      meta: { layout: 'auth', guest: true },
    },

    // --- Dashboard ---
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/pages/dashboard/DashboardPage.vue'),
      meta: { requiresAuth: true },
    },

    // --- Surveys ---
    {
      path: '/surveys',
      name: 'surveys',
      component: () => import('@/pages/surveys/SurveyListPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin', 'doctor'] },
    },
    {
      path: '/surveys/new',
      name: 'survey-new',
      component: () => import('@/pages/surveys/SurveyBuilderPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin'] },
    },
    {
      path: '/surveys/:id/edit',
      name: 'survey-edit',
      component: () => import('@/pages/surveys/SurveyBuilderPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin'] },
    },

    // --- Reports ---
    {
      path: '/reports',
      name: 'reports',
      component: () => import('@/pages/reports/ReportsListPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin'] },
    },
    {
      path: '/reports/doctor/:id',
      name: 'doctor-report',
      component: () => import('@/pages/reports/DoctorReportPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin', 'doctor'] },
    },

    // --- Users ---
    {
      path: '/users',
      name: 'users',
      component: () => import('@/pages/users/UserListPage.vue'),
      meta: { requiresAuth: true, roles: ['super_admin', 'clinic_admin'] },
    },

    // --- Clinic ---
    {
      path: '/clinic',
      name: 'clinic',
      component: () => import('@/pages/clinic/ClinicProfilePage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin', 'doctor'] },
    },

    // --- Billing ---
    {
      path: '/billing',
      name: 'billing',
      component: () => import('@/pages/billing/BillingPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin'] },
    },
    {
      path: '/billing/success',
      name: 'billing-success',
      component: () => import('@/pages/billing/BillingSuccessPage.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/billing/cancel',
      name: 'billing-cancel',
      component: () => import('@/pages/billing/BillingCancelPage.vue'),
      meta: { layout: 'public' },
    },

    // --- AI Insights ---
    {
      path: '/ai-insights',
      name: 'ai-insights',
      component: () => import('@/pages/ai-insights/AIInsightsPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin', 'doctor'] },
    },

    // --- Patients ---
    {
      path: '/patients',
      name: 'patients',
      component: () => import('@/pages/patients/PatientListPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin', 'doctor'] },
    },
    {
      path: '/patients/:id',
      name: 'patient-detail',
      component: () => import('@/pages/patients/PatientDetailPage.vue'),
      meta: { requiresAuth: true, roles: ['clinic_admin', 'doctor'] },
    },

    // --- Admin ---
    {
      path: '/admin/clinics',
      name: 'admin-clinics',
      component: () => import('@/pages/admin/AdminClinicsPage.vue'),
      meta: { requiresAuth: true, roles: ['super_admin'] },
    },

    // --- Public Feedback ---
    {
      path: '/feedback/success',
      name: 'feedback-success',
      component: () => import('@/pages/feedback/FeedbackSuccessPage.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/feedback/:survey_id',
      name: 'feedback',
      component: () => import('@/pages/feedback/FeedbackPublicPage.vue'),
      meta: { layout: 'public' },
    },

    // --- Errors ---
    {
      path: '/403',
      name: 'forbidden',
      component: () => import('@/pages/errors/ForbiddenPage.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/errors/NotFoundPage.vue'),
      meta: { layout: 'public' },
    },
  ],
})

// Navigation guards
router.beforeEach((to) => {
  const authStore = useAuthStore()

  // Guest routes — redirect to dashboard if authenticated
  if (to.meta.guest && authStore.isAuthenticated) {
    return '/dashboard'
  }

  // Public routes — no auth required
  if (!to.meta.requiresAuth) {
    return true
  }

  // Auth required but not authenticated
  if (!authStore.isAuthenticated) {
    return { path: '/auth/login', query: { redirect: to.fullPath } }
  }

  // Role check
  const allowedRoles = to.meta.roles as string[] | undefined
  if (allowedRoles && !allowedRoles.includes(authStore.userRole!)) {
    return '/403'
  }

  return true
})

export default router
