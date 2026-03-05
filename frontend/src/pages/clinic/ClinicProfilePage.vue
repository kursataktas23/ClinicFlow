<script setup lang="ts">
import { onMounted } from 'vue'
import { useClinicStore } from '@/stores/clinic.store'
import { formatDate, daysUntil } from '@/utils/formatters'
import { SUBSCRIPTION_LABELS, SUBSCRIPTION_SEVERITY } from '@/utils/constants'
import Tag from 'primevue/tag'
import Button from 'primevue/button'

const clinicStore = useClinicStore()

onMounted(() => {
  clinicStore.fetchClinic()
})
</script>

<template>
  <div class="clinic-page">
    <div class="page-header">
      <h1>Klinik Profili</h1>
    </div>

    <div v-if="clinicStore.isLoading" class="loading-state">
      <i class="pi pi-spin pi-spinner" style="font-size: 2rem; color: var(--primary)"></i>
    </div>

    <div v-else-if="clinicStore.clinic" class="profile-grid">
      <!-- Clinic Info Card -->
      <div class="card profile-card">
        <div class="profile-icon">
          <i class="pi pi-building"></i>
        </div>
        <h2>{{ clinicStore.clinic.name }}</h2>
        <p class="clinic-id">ID: {{ clinicStore.clinic.id }}</p>
        <div class="info-row">
          <span class="info-label">Kayıt Tarihi</span>
          <span class="info-value">{{ formatDate(clinicStore.clinic.created_at) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Durum</span>
          <Tag
            :value="clinicStore.clinic.is_active ? 'Aktif' : 'Pasif'"
            :severity="clinicStore.clinic.is_active ? 'success' : 'secondary'"
            rounded
          />
        </div>
      </div>

      <!-- Subscription Card -->
      <div class="card subscription-card">
        <h3><i class="pi pi-credit-card"></i> Abonelik Bilgileri</h3>
        <div class="info-row">
          <span class="info-label">Abonelik Durumu</span>
          <Tag
            :value="SUBSCRIPTION_LABELS[clinicStore.clinic.subscription_status]"
            :severity="SUBSCRIPTION_SEVERITY[clinicStore.clinic.subscription_status] as any"
            rounded
          />
        </div>
        <div class="info-row" v-if="clinicStore.clinic.subscription_plan">
          <span class="info-label">Plan</span>
          <span class="info-value plan-name">{{ clinicStore.clinic.subscription_plan }}</span>
        </div>
        <div class="info-row" v-if="clinicStore.clinic.subscription_ends_at">
          <span class="info-label">Bitiş Tarihi</span>
          <span class="info-value">
            {{ formatDate(clinicStore.clinic.subscription_ends_at) }}
            <span class="days-left" v-if="daysUntil(clinicStore.clinic.subscription_ends_at)">
              ({{ daysUntil(clinicStore.clinic.subscription_ends_at) }} gün kaldı)
            </span>
          </span>
        </div>

        <router-link
          v-if="clinicStore.clinic.subscription_status === 'inactive' || clinicStore.clinic.subscription_status === 'canceled'"
          to="/billing"
          class="cta-link"
        >
          <Button label="Abone Ol" icon="pi pi-credit-card" class="w-full cta-btn" />
        </router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.clinic-page {
  animation: countUp 0.4s ease-out;
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 3rem;
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 1.5rem;
}

.profile-card {
  text-align: center;
}

.profile-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 1rem;
  border-radius: var(--radius-xl);
  background: var(--primary-light);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: var(--primary);
}

.profile-card h2 {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  margin-bottom: 0.25rem;
}

.clinic-id {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  margin-bottom: 1.5rem;
  font-family: monospace;
}

.subscription-card h3 {
  font-size: var(--font-size-base);
  font-weight: 600;
  margin-bottom: 1.25rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 0;
  border-bottom: 1px solid var(--surface-border);
}

.info-row:last-of-type {
  border-bottom: none;
}

.info-label {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.info-value {
  font-size: var(--font-size-sm);
  font-weight: 500;
}

.plan-name {
  text-transform: capitalize;
}

.days-left {
  color: var(--text-muted);
  font-size: var(--font-size-xs);
}

.cta-link {
  display: block;
  margin-top: 1.5rem;
  text-decoration: none;
}

.cta-btn {
  width: 100%;
}

@media (max-width: 768px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
