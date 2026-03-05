<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { ROLES } from '@/utils/constants'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

interface MenuItem {
  label: string
  icon: string
  to: string
  roles?: string[]
}

const menuItems = computed<MenuItem[]>(() => {
  const items: MenuItem[] = [
    { label: 'Dashboard', icon: 'pi pi-th-large', to: '/dashboard' },
  ]

  const role = authStore.userRole

  if (role === ROLES.CLINIC_ADMIN || role === ROLES.DOCTOR) {
    items.push({ label: 'Anketler', icon: 'pi pi-list', to: '/surveys' })
  }

  if (role === ROLES.CLINIC_ADMIN) {
    // Admins usually want to see a list of doctors to pick a report
    items.push({ label: 'Raporlar', icon: 'pi pi-chart-bar', to: '/reports' })
  }
  if (role === ROLES.DOCTOR) {
    items.push({ label: 'Raporum', icon: 'pi pi-chart-bar', to: `/reports/doctor/${authStore.user?.id}` })
  }

  if (role === ROLES.SUPER_ADMIN || role === ROLES.CLINIC_ADMIN) {
    items.push({ label: 'Kullanıcılar', icon: 'pi pi-users', to: '/users' })
  }

  if (role === ROLES.CLINIC_ADMIN || role === ROLES.DOCTOR) {
    items.push({ label: 'Klinik Profili', icon: 'pi pi-building', to: '/clinic' })
  }

  if (role === ROLES.CLINIC_ADMIN) {
    items.push({ label: 'Abonelik', icon: 'pi pi-credit-card', to: '/billing' })
  }

  if (role === ROLES.CLINIC_ADMIN || role === ROLES.DOCTOR) {
    items.push({ label: 'Hastalar', icon: 'pi pi-id-card', to: '/patients' })
    items.push({ label: 'AI Insights', icon: 'pi pi-sparkles', to: '/ai-insights' })
  }

  if (role === ROLES.SUPER_ADMIN) {
    items.push({ label: 'Klinikler', icon: 'pi pi-building', to: '/admin/clinics' })
  }

  return items
})

function isActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-logo">
        <span class="logo-icon">
          <i class="pi pi-heart-fill"></i>
        </span>
        <span class="logo-text">ClinicFlow</span>
      </div>
    </div>

    <nav class="sidebar-nav">
      <router-link
        v-for="item in menuItems"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        :class="{ active: isActive(item.to) }"
      >
        <i :class="item.icon" class="nav-icon"></i>
        <span class="nav-label">{{ item.label }}</span>
      </router-link>
    </nav>

    <div class="sidebar-footer">
      <div class="user-info">
        <div class="user-avatar">
          <i class="pi pi-user"></i>
        </div>
        <div class="user-details">
          <span class="user-email">{{ authStore.user?.email }}</span>
          <span class="user-role">{{ authStore.userRole }}</span>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  z-index: 100;
  transition: width var(--transition-slow);
  overflow: hidden;
}

.sidebar-header {
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.logo-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #fff;
  font-size: 1rem;
  flex-shrink: 0;
}

.logo-text {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: #fff;
  letter-spacing: -0.02em;
}

.sidebar-nav {
  flex: 1;
  padding: 1rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.75rem;
  border-radius: var(--radius-md);
  color: var(--sidebar-text);
  font-size: var(--font-size-sm);
  font-weight: 500;
  transition: all var(--transition-fast);
  text-decoration: none;
  position: relative;
}

.nav-item:hover {
  background: var(--sidebar-hover);
  color: #fff;
}

.nav-item.active {
  background: var(--sidebar-active);
  color: #fff;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.4);
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: -0.75rem;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 60%;
  background: #fff;
  border-radius: 0 3px 3px 0;
}

.nav-icon {
  font-size: 1rem;
  width: 20px;
  text-align: center;
  flex-shrink: 0;
}

.sidebar-footer {
  padding: 1rem 1.25rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sidebar-text);
  font-size: 0.8rem;
  flex-shrink: 0;
}

.user-details {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.user-email {
  font-size: var(--font-size-xs);
  color: #fff;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-role {
  font-size: 10px;
  color: var(--sidebar-text);
  text-transform: capitalize;
}

@media (max-width: 1024px) {
  .sidebar {
    transform: translateX(-100%);
  }
  .sidebar.open {
    transform: translateX(0);
  }
}
</style>
