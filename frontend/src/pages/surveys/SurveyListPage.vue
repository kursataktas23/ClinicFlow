<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useSurveyStore } from '@/stores/survey.store'
import { useAuthStore } from '@/stores/auth.store'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { formatDate } from '@/utils/formatters'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import InputSwitch from 'primevue/inputswitch'
import Tag from 'primevue/tag'
import { useConfirm } from 'primevue/useconfirm'

const surveyStore = useSurveyStore()
const authStore = useAuthStore()
const toast = useToast()
const confirm = useConfirm()
const router = useRouter()

const page = ref(1)

const canManage = computed(() => authStore.isClinicAdmin)

onMounted(() => {
  surveyStore.fetchSurveys(1, 20)
})

function onPageChange(event: any) {
  page.value = event.page + 1
  surveyStore.fetchSurveys(page.value, event.rows)
}



function confirmDelete(survey: any) {
  confirm.require({
    message: `"${survey.title}" anketi silinecek. Onaylıyor musunuz?`,
    header: 'Anketi Sil',
    icon: 'pi pi-exclamation-triangle',
    rejectLabel: 'İptal',
    acceptLabel: 'Sil',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await surveyStore.deleteSurvey(survey.id)
        toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Anket silindi', life: 2000 })
      } catch {
        toast.add({ severity: 'error', summary: 'Hata', detail: 'Silinemedi', life: 4000 })
      }
    },
  })
}

function copySurveyLink(surveyId: string) {
  const base = window.location.origin
  const link = `${base}/feedback/${surveyId}?via=link`
  navigator.clipboard.writeText(link)
  toast.add({ severity: 'info', summary: 'Kopyalandı', detail: 'Anket linki panoya kopyalandı', life: 2000 })
}
</script>

<template>
  <div class="surveys-page">
    <div class="page-header">
      <h1>Anketler</h1>
      <Button
        v-if="canManage"
        label="Yeni Anket"
        icon="pi pi-plus"
        @click="router.push('/surveys/new')"
      />
    </div>

    <div class="card">
      <DataTable
        :value="surveyStore.surveys"
        :loading="surveyStore.isLoading"
        :paginator="surveyStore.total > 20"
        :rows="20"
        :totalRecords="surveyStore.total"
        :lazy="true"
        @page="onPageChange"
        responsiveLayout="scroll"
        stripedRows
        dataKey="id"
        emptyMessage="Henüz anket bulunmuyor"
      >
        <Column field="title" header="Başlık" sortable style="min-width: 200px">
          <template #body="{ data }">
            <span class="survey-title">{{ data.title }}</span>
          </template>
        </Column>
        <Column field="is_active" header="Durum" style="width: 120px">
          <template #body="{ data }">
            <Tag
              :value="data.is_active ? 'Aktif' : 'Pasif'"
              :severity="data.is_active ? 'success' : 'secondary'"
              rounded
            />
          </template>
        </Column>
        <Column field="created_at" header="Oluşturulma" sortable style="width: 150px">
          <template #body="{ data }">
            <span class="text-secondary">{{ formatDate(data.created_at) }}</span>
          </template>
        </Column>
        <Column header="Link" style="width: 100px">
          <template #body="{ data }">
            <Button
              icon="pi pi-copy"
              text
              rounded
              severity="secondary"
              v-tooltip.top="'Linki Kopyala'"
              @click="copySurveyLink(data.id)"
            />
          </template>
        </Column>
        <Column v-if="canManage" header="İşlemler" style="width: 130px">
          <template #body="{ data }">
            <div class="action-buttons">
              <Button
                icon="pi pi-pencil"
                text
                rounded
                severity="secondary"
                v-tooltip.top="'Düzenle'"
                @click="router.push(`/surveys/${data.id}/edit`)"
              />
              <Button
                icon="pi pi-trash"
                text
                rounded
                severity="danger"
                v-tooltip.top="'Sil'"
                @click="confirmDelete(data)"
              />
            </div>
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- Create Dialog and Edit Dialog are removed -->
  </div>
</template>

<style scoped>
.surveys-page {
  animation: countUp 0.4s ease-out;
}

.survey-title {
  font-weight: 500;
}

.text-secondary {
  color: var(--text-secondary);
  font-size: var(--font-size-sm);
}

.action-buttons {
  display: flex;
  gap: 0.25rem;
}

.dialog-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding-top: 0.5rem;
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

.char-count {
  text-align: right;
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.switch-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.w-full { width: 100%; }
</style>
