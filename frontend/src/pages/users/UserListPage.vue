<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useUserStore } from '@/stores/user.store'
import { useToast } from 'primevue/usetoast'
import { formatDate, formatDateTime } from '@/utils/formatters'
import { ROLE_LABELS } from '@/utils/constants'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

const userStore = useUserStore()
const toast = useToast()

const showCreateDialog = ref(false)
const newEmail = ref('')
const newFullName = ref('')
const newPassword = ref('')
const saving = ref(false)
const roleFilter = ref<string | undefined>(undefined)
const searchQuery = ref('')
let searchTimeout: ReturnType<typeof setTimeout>

const roleOptions = [
  { label: 'Tümü', value: undefined },
  { label: 'Doktor', value: 'doctor' },
  { label: 'Klinik Yöneticisi', value: 'clinic_admin' },
]

onMounted(() => {
  userStore.fetchUsers(1, 20)
})

function onSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    userStore.fetchUsers(1, 20, { role: roleFilter.value, search: searchQuery.value || undefined })
  }, 400)
}

function onRoleFilter() {
  userStore.fetchUsers(1, 20, { role: roleFilter.value, search: searchQuery.value || undefined })
}

function onPageChange(event: any) {
  userStore.fetchUsers(event.page + 1, event.rows, { role: roleFilter.value, search: searchQuery.value || undefined })
}

async function createUser() {
  if (!newEmail.value || !newPassword.value) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Lütfen tüm alanları doldurun', life: 3000 })
    return
  }
  if (newPassword.value.length < 8) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Şifre en az 8 karakter olmalı', life: 3000 })
    return
  }
  saving.value = true
  try {
    await userStore.createUser({
      email: newEmail.value,
      password: newPassword.value,
      role: 'doctor',
      fullName: newFullName.value,
    })
    showCreateDialog.value = false
    newEmail.value = ''
    newFullName.value = ''
    newPassword.value = ''
    toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Doktor oluşturuldu. Geçici şifreyi doktor ile paylaşın.', life: 5000 })
  } catch (err: any) {
    const msg = err.response?.data?.message || 'Oluşturulamadı'
    toast.add({ severity: 'error', summary: 'Hata', detail: msg, life: 4000 })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="users-page">
    <div class="page-header">
      <h1>Kullanıcılar</h1>
      <Button
        label="Doktor Ekle"
        icon="pi pi-user-plus"
        @click="showCreateDialog = true"
      />
    </div>

    <!-- Filters -->
    <div class="filters card">
      <div class="filter-group">
        <InputText
          v-model="searchQuery"
          placeholder="E-posta ile ara..."
          class="search-input"
          @input="onSearch"
        />
        <Select
          v-model="roleFilter"
          :options="roleOptions"
          optionLabel="label"
          optionValue="value"
          placeholder="Rol Filtresi"
          class="role-select"
          @change="onRoleFilter"
        />
      </div>
    </div>

    <div class="card">
      <DataTable
        :value="userStore.users"
        :loading="userStore.isLoading"
        :paginator="userStore.total > 20"
        :rows="20"
        :totalRecords="userStore.total"
        :lazy="true"
        @page="onPageChange"
        responsiveLayout="scroll"
        stripedRows
        dataKey="id"
        emptyMessage="Kullanıcı bulunamadı"
      >
        <Column field="full_name" header="Ad Soyad" sortable style="min-width: 180px">
          <template #body="{ data }">
            <span class="font-semibold">{{ data.full_name || '—' }}</span>
          </template>
        </Column>
        <Column field="email" header="E-posta" sortable style="min-width: 220px" />
        <Column field="role" header="Rol" style="width: 160px">
          <template #body="{ data }">
            <Tag
              :value="ROLE_LABELS[data.role] || data.role"
              :severity="data.role === 'clinic_admin' ? 'info' : 'secondary'"
              rounded
            />
          </template>
        </Column>
        <Column field="is_active" header="Durum" style="width: 100px">
          <template #body="{ data }">
            <Tag
              :value="data.is_active ? 'Aktif' : 'Pasif'"
              :severity="data.is_active ? 'success' : 'secondary'"
              rounded
            />
          </template>
        </Column>
        <Column field="last_login_at" header="Son Giriş" style="width: 170px">
          <template #body="{ data }">
            <span class="text-secondary">{{ formatDateTime(data.last_login_at) }}</span>
          </template>
        </Column>
        <Column field="created_at" header="Kayıt" style="width: 130px">
          <template #body="{ data }">
            <span class="text-secondary">{{ formatDate(data.created_at) }}</span>
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- Create Dialog -->
    <Dialog
      v-model:visible="showCreateDialog"
      header="Doktor Ekle"
      :modal="true"
      :style="{ width: '450px' }"
    >
      <div class="dialog-form">
        <div class="form-group">
          <label for="new-email">E-posta</label>
          <InputText
            id="new-email"
            v-model="newEmail"
            type="email"
            placeholder="doktor@klinik.com"
            class="w-full"
          />
        </div>
        <div class="form-group">
          <label for="new-fullname">Ad Soyad</label>
          <InputText
            id="new-fullname"
            v-model="newFullName"
            placeholder="Dr. Örnek İsim"
            class="w-full"
          />
        </div>
        <div class="form-group">
          <label for="new-pass">Geçici Şifre</label>
          <Password
            id="new-pass"
            v-model="newPassword"
            placeholder="En az 8 karakter"
            class="w-full"
            toggleMask
            :feedback="false"
            inputClass="w-full"
          />
        </div>
        <div class="info-note">
          <i class="pi pi-info-circle"></i>
          <span>Doktor rolü ile oluşturulur. Geçici şifreyi doktor ile güvenli bir şekilde paylaşın.</span>
        </div>
      </div>
      <template #footer>
        <Button label="İptal" text severity="secondary" @click="showCreateDialog = false" />
        <Button label="Oluştur" icon="pi pi-check" @click="createUser" :loading="saving" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.users-page {
  animation: countUp 0.4s ease-out;
}

.filters {
  margin-bottom: 1rem;
  padding: 1rem 1.5rem;
}

.filter-group {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 200px;
}

.role-select {
  width: 180px;
}

.text-secondary {
  color: var(--text-secondary);
  font-size: var(--font-size-sm);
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

.info-note {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  background: var(--primary-light);
  padding: 0.75rem;
  border-radius: var(--radius-md);
}

.info-note i {
  color: var(--primary);
  margin-top: 1px;
}

.w-full { width: 100%; }
</style>
