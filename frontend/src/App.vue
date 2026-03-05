<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'

const route = useRoute()
const layout = computed(() => (route.meta.layout as string) || 'dashboard')
</script>

<template>
  <Toast />
  <ConfirmDialog />

  <!-- Public / Auth layouts — no sidebar -->
  <div v-if="layout === 'public' || layout === 'auth'" class="layout-public">
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </div>

  <!-- Dashboard layout — sidebar + topbar -->
  <div v-else class="layout-dashboard">
    <AppSidebar />
    <div class="layout-main">
      <AppTopbar />
      <main class="layout-content">
        <router-view v-slot="{ Component }">
          <transition name="slide-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout-public {
  min-height: 100vh;
}

.layout-dashboard {
  display: flex;
  min-height: 100vh;
}

.layout-main {
  flex: 1;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  transition: margin-left var(--transition-slow);
}

.layout-content {
  flex: 1;
  padding: 1.5rem 2rem;
  max-width: 1400px;
  width: 100%;
  margin: 0 auto;
}

@media (max-width: 1024px) {
  .layout-main {
    margin-left: 0;
  }
}

@media (max-width: 768px) {
  .layout-content {
    padding: 1rem;
  }
}
</style>
