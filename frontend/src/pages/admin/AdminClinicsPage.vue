<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminService } from '@/services/admin.service'
import { formatDate } from '@/utils/formatters'
import { SUBSCRIPTION_LABELS, SUBSCRIPTION_SEVERITY } from '@/utils/constants'
import type { Clinic } from '@/types/clinic.types'
import type { PaginationMeta } from '@/types/api.types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import Select from 'primevue/select'

const clinics = ref<Clinic[]>([])
const meta = ref<PaginationMeta | null>(null)
const isLoading = ref(true)
const statusFilter = ref<string | undefined>(undefined)

const statusOptions = [
  { label: 'Tümü', value: undefined },
  { label: 'Aktif', value: 'active' },
  { label: 'Pasif', value: 'inactive' },
  { label: 'Ödeme Gecikmiş', value: 'past_due' },
  { label: 'İptal Edildi', value: 'canceled' },
]

async function fetchClinics(page = 1, limit = 20) {
  isLoading.value = true
  try {
    const res = await adminService.listClinics({ page, limit, status: statusFilter.value })
    clinics.value = res.data.data
    meta.value = res.data.meta || null
  } finally {
    isLoading.value = false
  }
}

function onStatusFilter() { fetchClinics(1, 20) }
function onPageChange(event: any) { fetchClinics(event.page + 1, event.rows) }
onMounted(() => fetchClinics())
</script>

<template>
  <div class="admin-page">
    <div class="page-header">
      <h1>Klinik Yönetimi</h1>
    </div>
    <div class="filters card">
      <Select v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" placeholder="Abonelik Durumu" class="status-select" @change="onStatusFilter" />
    </div>
    <div class="card">
      <DataTable :value="clinics" :loading="isLoading" :paginator="(meta?.total || 0) > 20" :rows="20" :totalRecords="meta?.total || 0" :lazy="true" @page="onPageChange" responsiveLayout="scroll" stripedRows dataKey="id" emptyMessage="Klinik bulunamadı">
        <Column field="name" header="Klinik Adı" sortable style="min-width: 200px">
          <template #body="{ data }"><span style="font-weight:500">{{ data.name }}</span></template>
        </Column>
        <Column field="subscription_status" header="Abonelik" style="width: 160px">
          <template #body="{ data }"><Tag :value="SUBSCRIPTION_LABELS[data.subscription_status]" :severity="SUBSCRIPTION_SEVERITY[data.subscription_status] as any" rounded /></template>
        </Column>
        <Column field="subscription_plan" header="Plan" style="width: 120px">
          <template #body="{ data }"><span style="color:var(--text-secondary);font-size:var(--font-size-sm)">{{ data.subscription_plan || '—' }}</span></template>
        </Column>
        <Column field="is_active" header="Aktif" style="width: 100px">
          <template #body="{ data }"><Tag :value="data.is_active ? 'Evet' : 'Hayır'" :severity="data.is_active ? 'success' : 'secondary'" rounded /></template>
        </Column>
        <Column field="created_at" header="Kayıt" style="width: 130px">
          <template #body="{ data }"><span style="color:var(--text-secondary);font-size:var(--font-size-sm)">{{ formatDate(data.created_at) }}</span></template>
        </Column>
      </DataTable>
    </div>
  </div>
</template>

<style scoped>
.admin-page { animation: countUp 0.4s ease-out; }
.filters { margin-bottom: 1rem; padding: 1rem 1.5rem; }
.status-select { width: 200px; }
</style>
