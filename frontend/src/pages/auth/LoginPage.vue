<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const email = ref('')
const password = ref('')
const isLoading = ref(false)

async function handleLogin() {
  if (!email.value || !password.value) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Lütfen tüm alanları doldurun', life: 3000 })
    return
  }
  isLoading.value = true
  try {
    await authStore.login(email.value, password.value)
    const redirect = (route.query.redirect as string) || '/dashboard'
    router.push(redirect)
    toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Giriş yapıldı', life: 2000 })
  } catch (err: any) {
    const msg = err.response?.data?.message || 'Giriş yapılamadı'
    toast.add({ severity: 'error', summary: 'Hata', detail: msg, life: 4000 })
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-header">
        <div class="auth-logo">
          <span class="logo-icon"><i class="pi pi-heart-fill"></i></span>
          <span class="logo-text">ClinicFlow</span>
        </div>
        <p class="auth-subtitle">Klinik yönetim paneline giriş yapın</p>
      </div>

      <form @submit.prevent="handleLogin" class="auth-form">
        <div class="form-group">
          <label for="email">E-posta</label>
          <InputText
            id="email"
            v-model="email"
            type="email"
            placeholder="ornek@klinik.com"
            class="w-full"
            autocomplete="email"
          />
        </div>

        <div class="form-group">
          <label for="password">Şifre</label>
          <Password
            id="password"
            v-model="password"
            placeholder="••••••••"
            class="w-full"
            :feedback="false"
            toggleMask
            inputClass="w-full"
            autocomplete="current-password"
          />
        </div>

        <Button
          type="submit"
          label="Giriş Yap"
          icon="pi pi-sign-in"
          class="w-full auth-submit"
          :loading="isLoading"
        />
      </form>

      <div class="auth-footer">
        <span>Hesabınız yok mu?</span>
        <router-link to="/auth/register">Kayıt Ol</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4f46e5 100%);
  padding: 1rem;
}

.auth-card {
  background: var(--surface);
  border-radius: var(--radius-xl);
  padding: 2.5rem;
  width: 100%;
  max-width: 420px;
  box-shadow: var(--shadow-xl);
}

.auth-header {
  text-align: center;
  margin-bottom: 2rem;
}

.auth-logo {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  margin-bottom: 0.75rem;
}

.logo-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #fff;
  font-size: 1.1rem;
}

.logo-text {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--text-color);
}

.auth-subtitle {
  color: var(--text-secondary);
  font-size: var(--font-size-sm);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-group label {
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--text-color);
}

.w-full {
  width: 100%;
}

.auth-submit {
  margin-top: 0.5rem;
  height: 44px;
  font-size: var(--font-size-base);
}

.auth-footer {
  text-align: center;
  margin-top: 1.5rem;
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  display: flex;
  gap: 0.375rem;
  justify-content: center;
}

.auth-footer a {
  font-weight: 600;
}
</style>
