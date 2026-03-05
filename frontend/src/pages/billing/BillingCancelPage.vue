<script setup lang="ts">
import { useRouter } from 'vue-router'
import Button from 'primevue/button'

const router = useRouter()
</script>

<template>
  <div class="result-page">
    <div class="result-card">
      <div class="result-icon warning">
        <i class="pi pi-exclamation-triangle"></i>
      </div>
      <h1>Ödeme İptal Edildi</h1>
      <p>Ödeme işleminiz iptal edildi. Endişelenmeyin, herhangi bir ücret yansıtılmadı.</p>
      <div class="result-actions">
        <Button label="Tekrar Dene" icon="pi pi-refresh" @click="router.push('/billing')" class="w-full" />
        <Button label="Dashboard'a Git" icon="pi pi-home" severity="secondary" text @click="router.push('/dashboard')" class="w-full" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.result-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  padding: 1rem;
}

.result-card {
  background: var(--surface);
  border-radius: var(--radius-xl);
  padding: 3rem 2.5rem;
  width: 100%;
  max-width: 440px;
  text-align: center;
  box-shadow: var(--shadow-xl);
}

.result-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 1.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
}

.result-icon.warning {
  background: var(--warning-light);
  color: var(--warning);
}

h1 {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  margin-bottom: 0.5rem;
}

p {
  color: var(--text-secondary);
  font-size: var(--font-size-sm);
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

.result-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.w-full { width: 100%; }
</style>
