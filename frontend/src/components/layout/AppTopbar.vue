<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import Button from 'primevue/button'
import Menu from 'primevue/menu'

const authStore = useAuthStore()
const isDark = ref(document.documentElement.classList.contains('dark'))
const profileMenu = ref()
const profileMenuItems = ref([
  {
    label: 'Çıkış Yap',
    icon: 'pi pi-sign-out',
    command: () => authStore.logout(),
  },
])

function toggleDarkMode() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

function toggleProfileMenu(event: Event) {
  profileMenu.value.toggle(event)
}

// Init theme from storage
const savedTheme = localStorage.getItem('theme')
if (savedTheme === 'dark') {
  document.documentElement.classList.add('dark')
  isDark.value = true
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <!-- Mobile menu toggle would go here -->
    </div>

    <div class="topbar-right">
      <Button
        :icon="isDark ? 'pi pi-sun' : 'pi pi-moon'"
        severity="secondary"
        text
        rounded
        class="theme-toggle"
        @click="toggleDarkMode"
        v-tooltip.bottom="isDark ? 'Aydınlık Mod' : 'Karanlık Mod'"
      />

      <Button
        icon="pi pi-user"
        severity="secondary"
        text
        rounded
        class="profile-btn"
        @click="toggleProfileMenu"
        v-tooltip.bottom="authStore.user?.email"
      />
      <Menu ref="profileMenu" :model="profileMenuItems" :popup="true" />
    </div>
  </header>
</template>

<style scoped>
.topbar {
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  background: var(--surface);
  border-bottom: 1px solid var(--surface-border);
  position: sticky;
  top: 0;
  z-index: 50;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.theme-toggle,
.profile-btn {
  width: 36px;
  height: 36px;
}

@media (max-width: 768px) {
  .topbar {
    padding: 0 1rem;
  }
}
</style>
