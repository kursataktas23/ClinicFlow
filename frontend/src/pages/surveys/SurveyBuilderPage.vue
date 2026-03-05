<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { surveyService } from '@/services/survey.service'
import type { Survey, SurveyQuestion, QuestionType } from '@/types/survey.types'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Dropdown from 'primevue/dropdown'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const isEdit = computed(() => !!route.params.id)
const isLoading = ref(false)
const isSaving = ref(false)

const survey = ref<Partial<Survey>>({
  title: '',
  description: '',
  thank_you_message: 'Geri bildiriminiz için teşekkürler!',
  questions: []
})

// Question Dialog
const showQuestionDialog = ref(false)
const editingQuestionIndex = ref<number | null>(null)
const currentQuestion = ref<SurveyQuestion>({
  id: '',
  type: 'rating',
  text: '',
  required: true,
  options: []
})

const questionTypes = [
  { label: 'Yıldız Rating (1-5)', value: 'rating', icon: 'pi pi-star' },
  { label: 'NPS (0-10)', value: 'nps', icon: 'pi pi-chart-bar' },
  { label: 'Çoktan Seçmeli', value: 'multiple_choice', icon: 'pi pi-list' },
  { label: 'Açık Metin', value: 'open_text', icon: 'pi pi-align-left' },
  { label: 'Evet/Hayır', value: 'yes_no', icon: 'pi pi-check-circle' }
]

onMounted(async () => {
  if (isEdit.value) {
    await fetchSurvey()
  }
})

const fetchSurvey = async () => {
  isLoading.value = true
  try {
    const res = await surveyService.getById(route.params.id as string)
    survey.value = res.data.data
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Anket yüklenemedi', life: 3000 })
    router.push('/surveys')
  } finally {
    isLoading.value = false
  }
}

const openNewQuestion = () => {
  editingQuestionIndex.value = null
  currentQuestion.value = {
    id: Math.random().toString(36).substring(7),
    type: 'rating',
    text: '',
    required: true,
    options: []
  }
  showQuestionDialog.value = true
}

const editQuestion = (index: number) => {
  editingQuestionIndex.value = index
  currentQuestion.value = { ...(survey.value.questions![index] as SurveyQuestion) }
  if (!currentQuestion.value.options) currentQuestion.value.options = []
  showQuestionDialog.value = true
}

const removeQuestion = (index: number) => {
  survey.value.questions!.splice(index, 1)
}

const saveQuestion = () => {
  if (!currentQuestion.value.text) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Soru metni boş olamaz', life: 2000 })
    return
  }

  if (editingQuestionIndex.value !== null) {
    survey.value.questions![editingQuestionIndex.value] = { ...currentQuestion.value }
  } else {
    survey.value.questions!.push({ ...currentQuestion.value })
  }
  showQuestionDialog.value = false
}

const saveSurvey = async () => {
  if (!survey.value.title) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Anket başlığı gereklidir', life: 2000 })
    return
  }

  isSaving.value = true
  try {
    if (isEdit.value) {
      await surveyService.update(route.params.id as string, survey.value)
      toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Anket güncellendi', life: 3000 })
    } else {
      await surveyService.create(survey.value as any)
      toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Anket oluşturuldu', life: 3000 })
    }
    router.push('/surveys')
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Kaydetme başarısız', life: 3000 })
  } finally {
    isSaving.value = false
  }
}

const addOption = () => {
  if (!currentQuestion.value.options) currentQuestion.value.options = []
  currentQuestion.value.options.push('')
}

const removeOption = (idx: number) => {
  currentQuestion.value.options!.splice(idx, 1)
}

const moveQuestion = (idx: number, dir: number) => {
  const newIdx = idx + dir
  if (newIdx < 0 || newIdx >= survey.value.questions!.length) return
  const temp = survey.value.questions![idx] as SurveyQuestion
  survey.value.questions![idx] = survey.value.questions![newIdx] as SurveyQuestion
  survey.value.questions![newIdx] = temp
}
</script>

<template>
  <div class="survey-builder">
    <div class="page-header">
      <div class="flex items-center gap-3">
        <Button icon="pi pi-arrow-left" severity="secondary" @click="router.push('/surveys')" />
        <h1>{{ isEdit ? 'Anketi Düzenle' : 'Yeni Anket Oluştur' }}</h1>
      </div>
      <div class="header-actions">
        <Button 
          label="Anketi Kaydet" 
          icon="pi pi-save" 
          :loading="isSaving" 
          @click="saveSurvey" 
        />
      </div>
    </div>

    <div v-if="isLoading" class="flex justify-center p-8">
      <i class="pi pi-spin pi-spinner text-3xl"></i>
    </div>

    <div v-else class="builder-grid">
      <!-- Left: Settings -->
      <div class="builder-sidebar">
        <div class="card card-elevated">
          <h3>Genel Ayarlar</h3>
          <div class="field">
            <label for="title">Anket Başlığı</label>
            <InputText id="title" v-model="survey.title" placeholder="Giriş başlığı" class="w-full" />
          </div>
          <div class="field">
            <label for="desc">Açıklama (Opsiyonel)</label>
            <Textarea id="desc" v-model="survey.description" rows="3" placeholder="Hastaya gösterilecek kısa metin" class="w-full" />
          </div>
          <div class="field">
            <label for="thankyou">Teşekkür Mesajı</label>
            <InputText id="thankyou" v-model="survey.thank_you_message" class="w-full" />
          </div>
        </div>

        <div class="card card-elevated mt-4">
          <h3>Soru Tipleri</h3>
          <p class="text-sm text-secondary mb-4">Ankete yeni sorular eklemek için seçin.</p>
          <div class="question-type-list">
            <div 
              v-for="qt in questionTypes" 
              :key="qt.value" 
              class="qt-item" 
              @click="openNewQuestion"
            >
              <i :class="qt.icon"></i>
              <span>{{ qt.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Questions Timeline -->
      <div class="main-builder">
        <div class="card card-elevated">
          <div class="flex justify-between items-center mb-6">
            <h3>Sorular ({{ survey.questions?.length || 0 }})</h3>
            <Button label="Soru Ekle" icon="pi pi-plus" text @click="openNewQuestion" />
          </div>

          <div v-if="!survey.questions?.length" class="empty-questions">
            <i class="pi pi-list"></i>
            <p>Henüz soru eklenmedi. Başlamak için butona tıklayın.</p>
          </div>

          <div v-else class="questions-list">
            <div 
              v-for="(q, idx) in survey.questions" 
              :key="q.id" 
              class="q-card"
            >
              <div class="q-card-header">
                <span class="q-index">#{{ idx + 1 }}</span>
                <span class="q-type-badge">{{ q.type }}</span>
                <div class="q-actions">
                  <Button icon="pi pi-chevron-up" text rounded severity="secondary" size="small" @click="moveQuestion(idx, -1)" />
                  <Button icon="pi pi-chevron-down" text rounded severity="secondary" size="small" @click="moveQuestion(idx, 1)" />
                  <Button icon="pi pi-pencil" text rounded severity="info" size="small" @click="editQuestion(idx)" />
                  <Button icon="pi pi-trash" text rounded severity="danger" size="small" @click="removeQuestion(idx)" />
                </div>
              </div>
              <div class="q-card-body">
                <p class="q-text">{{ q.text }}</p>
                <div v-if="q.required" class="required-flag">* Zorunlu</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Question Dialog -->
    <Dialog 
      v-model:visible="showQuestionDialog" 
      :header="editingQuestionIndex !== null ? 'Soruyu Düzenle' : 'Yeni Soru'" 
      modal 
      class="question-dialog"
    >
      <div class="field">
        <label>Soru Tipi</label>
        <Dropdown 
          v-model="currentQuestion.type" 
          :options="questionTypes" 
          optionLabel="label" 
          optionValue="value" 
          class="w-full"
        />
      </div>

      <div class="field">
        <label>Soru Metni</label>
        <InputText v-model="currentQuestion.text" class="w-full" placeholder="Örn: Doktorunuzdan memnun kaldınız mı?" />
      </div>

      <div class="field flex items-center gap-2">
        <Checkbox v-model="currentQuestion.required" :binary="true" inputId="req" />
        <label for="req" class="mb-0">Cevaplanması zorunlu olsun</label>
      </div>

      <!-- Multiple Choice Options -->
      <div v-if="currentQuestion.type === 'multiple_choice'" class="field mt-4">
        <label>Seçenekler</label>
        <div v-for="(opt, oIdx) in currentQuestion.options" :key="oIdx" class="flex gap-2 mb-2">
          <InputText v-model="currentQuestion.options![oIdx]" class="flex-grow" :placeholder="`Seçenek ${oIdx + 1}`" />
          <Button icon="pi pi-times" severity="danger" text @click="removeOption(oIdx)" />
        </div>
        <Button label="Seçenek Ekle" icon="pi pi-plus" text @click="addOption" />
      </div>

      <template #footer>
        <Button label="İptal" icon="pi pi-times" text @click="showQuestionDialog = false" />
        <Button label="Soruyu Kaydet" icon="pi pi-check" @click="saveQuestion" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.builder-grid {
  display: grid;
  grid-template-columns: 350px 1fr;
  gap: 1.5rem;
  margin-top: 1.5rem;
}

.field {
  margin-bottom: 1.25rem;
}

.field label {
  display: block;
  font-weight: 500;
  font-size: var(--font-size-sm);
  margin-bottom: 0.5rem;
}

.question-type-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.qt-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: var(--surface-hover);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  border: 1px solid transparent;
}

.qt-item:hover {
  background: var(--primary-light);
  border-color: var(--primary);
  color: var(--primary);
}

.empty-questions {
  text-align: center;
  padding: 4rem 2rem;
  color: var(--text-muted);
}

.empty-questions i {
  font-size: 3rem;
  margin-bottom: 1rem;
  opacity: 0.3;
}

.questions-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.q-card {
  padding: 1.25rem;
  background: var(--surface-ground);
  border-radius: var(--radius-lg);
  border: 1px solid var(--surface-border);
}

.q-card-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.q-index {
  font-weight: 700;
  color: var(--primary);
}

.q-type-badge {
  font-size: 10px;
  background: var(--surface-300);
  color: var(--text-secondary);
  padding: 2px 6px;
  border-radius: 4px;
  text-transform: uppercase;
  font-weight: 600;
}

.q-actions {
  margin-left: auto;
  display: flex;
  gap: 0.25rem;
}

.q-text {
  font-size: var(--font-size-md);
  font-weight: 500;
}

.required-flag {
  font-size: var(--font-size-xs);
  color: var(--danger);
  margin-top: 0.25rem;
}

.question-dialog {
  width: 500px;
}
</style>
