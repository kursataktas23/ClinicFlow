<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { patientService } from '@/services/patient.service'
import type { Patient } from '@/types/patient.types'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'
import { useAuthStore } from '@/stores/auth.store'

const authStore = useAuthStore()
const toast = useToast()

const patients = ref<Patient[]>([])
const isLoading = ref(true)
const search = ref('')
const searchTimeout = ref<ReturnType<typeof setTimeout>>()

const page = ref(1)
const limit = ref(20)
const total = ref(0)
const totalPages = ref(0)

// New patient dialog
const showNewDialog = ref(false)
const newPatient = ref({ phone: '', email: '', full_name: '' })
const isCreating = ref(false)

async function fetchPatients() {
  isLoading.value = true
  try {
    const { data: res } = await patientService.list({
      page: page.value,
      limit: limit.value,
      search: search.value || undefined,
    })
    patients.value = res.data
    if (res.meta) {
      total.value = res.meta.total
      totalPages.value = res.meta.totalPages
    }
  } catch {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Hastalar yüklenemedi', life: 3000 })
  } finally {
    isLoading.value = false
  }
}

function onSearchInput() {
  clearTimeout(searchTimeout.value)
  searchTimeout.value = setTimeout(() => {
    page.value = 1
    fetchPatients()
  }, 400)
}

function goToPage(p: number) {
  page.value = p
  fetchPatients()
}

async function createPatient() {
  if (!newPatient.value.phone && !newPatient.value.email) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Telefon veya e-posta gereklidir', life: 3000 })
    return
  }
  isCreating.value = true
  try {
    await patientService.create({
      phone: newPatient.value.phone || undefined,
      email: newPatient.value.email || undefined,
      full_name: newPatient.value.full_name || undefined,
    })
    toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Hasta oluşturuldu', life: 3000 })
    showNewDialog.value = false
    newPatient.value = { phone: '', email: '', full_name: '' }
    fetchPatients()
  } catch (err: any) {
    const msg = err.response?.data?.message || 'Hasta oluşturulamadı'
    toast.add({ severity: 'error', summary: 'Hata', detail: msg, life: 4000 })
  } finally {
    isCreating.value = false
  }
}

function churnSeverity(score: number): string {
  if (score >= 0.7) return 'danger'
  if (score >= 0.4) return 'warn'
  return 'success'
}

function churnLabel(score: number): string {
  if (score >= 0.7) return 'Yüksek Risk'
  if (score >= 0.4) return 'Orta Risk'
  return 'Düşük Risk'
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' })
}

onMounted(fetchPatients)
</script>

<template>
  <div class="patients-page">
    <div class="page-header">
      <div>
        <h1>Hastalar</h1>
        <p class="page-subtitle">Hasta profilleri ve yolculuk takibi</p>
      </div>
      <Button
        label="Yeni Hasta"
        icon="pi pi-plus"
        @click="showNewDialog = true"
      />
    </div>

    <!-- Search -->
    <div class="search-bar">
      <span class="p-input-icon-left w-full">
        <i class="pi pi-search" />
        <InputText
          v-model="search"
          placeholder="Ad, telefon veya e-posta ile ara..."
          class="w-full"
          @input="onSearchInput"
        />
      </span>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="loading-state">
      <div v-for="i in 5" :key="i" class="card skeleton-row">
        <div class="skeleton skeleton-avatar"></div>
        <div class="skeleton-body">
          <div class="skeleton skeleton-text-md"></div>
          <div class="skeleton skeleton-text-sm"></div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else-if="patients.length === 0" class="empty-state card-elevated">
      <i class="pi pi-users"></i>
      <h3>Henüz hasta yok</h3>
      <p>Hasta geri bildirim gönderdiğinde otomatik olarak profil oluşturulur.<br>Veya manuel olarak ekleyebilirsiniz.</p>
      <Button label="Hasta Ekle" icon="pi pi-plus" @click="showNewDialog = true" />
    </div>

    <!-- Patient List -->
    <div v-else class="patient-list">
      <router-link
        v-for="patient in patients"
        :key="patient.id"
        :to="`/patients/${patient.id}`"
        class="patient-row card-elevated"
      >
        <div class="patient-avatar">
          <i class="pi pi-user"></i>
        </div>
        <div class="patient-info">
          <span class="patient-name">{{ patient.full_name || 'İsimsiz Hasta' }}</span>
          <div class="patient-contacts">
            <span v-if="patient.phone" class="contact"><i class="pi pi-phone"></i> {{ patient.phone }}</span>
            <span v-if="patient.email" class="contact"><i class="pi pi-envelope"></i> {{ patient.email }}</span>
          </div>
        </div>
        <div class="patient-stats">
          <div class="stat-item">
            <span class="stat-label">Ziyaret</span>
            <span class="stat-value">{{ patient.total_visits }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Ort. Puan</span>
            <span class="stat-value">{{ patient.lifetime_avg_rating ? Number(patient.lifetime_avg_rating).toFixed(1) : '—' }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Son Ziyaret</span>
            <span class="stat-value">{{ formatDate(patient.last_visit_at) }}</span>
          </div>
        </div>
        <Tag
          v-if="authStore.isClinicAdmin && patient.doctor_name"
          :value="patient.doctor_name"
          severity="secondary"
          class="doctor-tag"
          icon="pi pi-user"
        />
        <Tag
          :value="churnLabel(patient.churn_risk_score)"
          :severity="churnSeverity(patient.churn_risk_score) as any"
          class="churn-tag"
        />
        <i class="pi pi-chevron-right row-arrow"></i>
      </router-link>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="pagination">
        <Button
          icon="pi pi-chevron-left"
          text
          :disabled="page === 1"
          @click="goToPage(page - 1)"
        />
        <span class="page-info">{{ page }} / {{ totalPages }}</span>
        <Button
          icon="pi pi-chevron-right"
          text
          :disabled="page >= totalPages"
          @click="goToPage(page + 1)"
        />
      </div>
    </div>

    <!-- New Patient Dialog -->
    <Dialog
      v-model:visible="showNewDialog"
      header="Yeni Hasta Ekle"
      :modal="true"
      :style="{ width: '420px' }"
    >
      <div class="dialog-form">
        <div class="form-group">
          <label>Ad Soyad</label>
          <InputText v-model="newPatient.full_name" placeholder="Hasta adı" class="w-full" />
        </div>
        <div class="form-group">
          <label>Telefon</label>
          <InputText v-model="newPatient.phone" placeholder="+90 5XX XXX XX XX" class="w-full" />
        </div>
        <div class="form-group">
          <label>E-posta</label>
          <InputText v-model="newPatient.email" placeholder="hasta@email.com" class="w-full" />
        </div>
        <small class="hint">Telefon veya e-posta alanlarından en az biri gereklidir.</small>
      </div>
      <template #footer>
        <Button label="İptal" text @click="showNewDialog = false" />
        <Button label="Oluştur" icon="pi pi-check" :loading="isCreating" @click="createPatient" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.patients-page {
  animation: countUp 0.4s ease-out;
}

.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.search-bar {
  margin-bottom: 1.5rem;
}

.search-bar .p-input-icon-left {
  display: flex;
  align-items: center;
  position: relative;
}

.search-bar .p-input-icon-left > i {
  position: absolute;
  left: 0.75rem;
  color: var(--text-muted);
  z-index: 1;
}

.search-bar input {
  padding-left: 2.25rem;
}

.w-full { width: 100%; }

/* Patient list */
.patient-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.patient-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  text-decoration: none;
  color: var(--text-color);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.patient-row:hover {
  border-color: var(--primary);
  transform: translateY(-1px);
}

.patient-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--primary-light);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
  font-size: 1.1rem;
  flex-shrink: 0;
}

.patient-info {
  flex: 1;
  min-width: 0;
}

.patient-name {
  font-weight: 600;
  font-size: var(--font-size-base);
  display: block;
}

.patient-contacts {
  display: flex;
  gap: 1rem;
  margin-top: 0.25rem;
}

.contact {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.patient-stats {
  display: flex;
  gap: 1.5rem;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 10px;
  color: var(--text-muted);
  text-transform: uppercase;
  display: block;
  margin-bottom: 0.125rem;
}

.stat-value {
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.churn-tag, .doctor-tag {
  flex-shrink: 0;
}

.doctor-tag {
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  color: var(--text-secondary);
}

.row-arrow {
  color: var(--text-muted);
  font-size: 0.75rem;
  flex-shrink: 0;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
}

.page-info {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

/* Empty state */
.empty-state {
  text-align: center;
  padding: 3rem 2rem;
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
  font-size: var(--font-size-sm);
  margin-bottom: 1.5rem;
}

/* Dialog form */
.dialog-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-group label {
  font-size: var(--font-size-sm);
  font-weight: 500;
}

.hint {
  color: var(--text-muted);
  font-size: var(--font-size-xs);
}

/* Skeleton */
.skeleton-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
}

.skeleton {
  background: linear-gradient(90deg, var(--surface-ground) 25%, var(--surface-hover) 50%, var(--surface-ground) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
}

.skeleton-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  flex-shrink: 0;
}

.skeleton-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.skeleton-text-md { height: 14px; width: 50%; }
.skeleton-text-sm { height: 12px; width: 35%; }

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

@media (max-width: 768px) {
  .patient-stats {
    display: none;
  }
  .patient-row {
    padding: 0.875rem 1rem;
  }
}
</style>
