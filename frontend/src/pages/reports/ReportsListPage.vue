<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { userService } from '@/services/user.service'
import type { User } from '@/types/auth.types'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'

const toast = useToast()
const doctors = ref<User[]>([])
const isLoading = ref(true)

async function fetchDoctors() {
  isLoading.value = true
  try {
    const { data: res } = await userService.list()
    // Filter only doctors
    doctors.value = res.data.filter((u: User) => u.role === 'doctor')
  } catch {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Doktor listesi yüklenemedi', life: 3000 })
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchDoctors)
</script>

<template>
  <div class="reports-list-page">
    <div class="page-header">
      <div>
        <h1>Doktor Raporları</h1>
        <p class="page-subtitle">Klinik bünyesindeki doktorların performans analizleri</p>
      </div>
    </div>

    <div v-if="isLoading" class="stat-grid">
      <div v-for="i in 3" :key="i" class="card skeleton-card">
        <div class="skeleton skeleton-avatar-lg"></div>
        <div class="skeleton-body">
          <div class="skeleton skeleton-text-md"></div>
          <div class="skeleton skeleton-text-sm"></div>
        </div>
      </div>
    </div>

    <div v-else-if="doctors.length === 0" class="empty-state card-elevated">
      <i class="pi pi-users"></i>
      <h3>Henüz doktor bulunmuyor</h3>
      <p>Raporları görüntülemek için önce "Kullanıcılar" menüsünden doktor eklemelisiniz.</p>
      <router-link to="/users">
        <Button label="Kullanıcı Yönetimi" icon="pi pi-users" />
      </router-link>
    </div>

    <div v-else class="doctors-grid">
      <router-link
        v-for="doc in doctors"
        :key="doc.id"
        :to="`/reports/doctor/${doc.id}`"
        class="doctor-card card-elevated"
      >
        <div class="doctor-avatar">
          <i class="pi pi-user"></i>
        </div>
        <div class="doctor-info">
          <span class="doctor-name">{{ doc.full_name || doc.email }}</span>
          <span class="doctor-email">{{ doc.email }}</span>
        </div>
        <div class="doctor-action">
          <span class="view-label">Raporu Gör</span>
          <i class="pi pi-chevron-right"></i>
        </div>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.reports-list-page {
  animation: countUp 0.4s ease-out;
}

.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

.doctors-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}

.doctor-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
  text-decoration: none;
  color: var(--text-color);
  transition: all var(--transition-fast);
}

.doctor-card:hover {
  border-color: var(--primary);
  transform: translateY(-2px);
}

.doctor-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--primary-light);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
  font-size: 1.25rem;
  flex-shrink: 0;
}

.doctor-info {
  flex: 1;
  min-width: 0;
}

.doctor-name {
  display: block;
  font-weight: 600;
  font-size: var(--font-size-base);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.doctor-email {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  display: block;
}

.doctor-action {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--primary);
}

.view-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.skeleton-avatar-lg {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  margin-bottom: 1rem;
}

.empty-state {
  text-align: center;
  padding: 4rem 2rem;
  margin-top: 2rem;
}

.empty-state i {
  font-size: 3rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
}

.empty-state h3 {
  margin-bottom: 0.5rem;
}

.empty-state p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}
</style>
