<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'

const router = useRouter()
const countdown = ref(5)

onMounted(() => {
  const timer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(timer)
      router.push('/dashboard')
    }
  }, 1000)
})
</script>

<template>
  <div class="result-page">
    <div class="result-card">
      <div class="result-icon success">
        <i class="pi pi-check-circle"></i>
      </div>
      <h1>Aboneliğiniz Aktif!</h1>
      <p>Ödemeniz başarıyla tamamlandı. Artık tüm özellikleri kullanabilirsiniz.</p>
      <Button label="Dashboard'a Git" icon="pi pi-arrow-right" @click="router.push('/dashboard')" class="result-btn" />
      <span class="auto-redirect">{{ countdown }} saniye içinde yönlendirileceksiniz...</span>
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

.result-icon.success {
  background: var(--success-light);
  color: var(--success);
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

.result-btn {
  width: 100%;
  height: 44px;
  margin-bottom: 1rem;
}

.auto-redirect {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}
</style>
