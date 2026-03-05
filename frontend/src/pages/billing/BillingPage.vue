<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useClinicStore } from '@/stores/clinic.store'
import { billingService } from '@/services/billing.service'
import { useToast } from 'primevue/usetoast'
import { SUBSCRIPTION_LABELS, SUBSCRIPTION_SEVERITY } from '@/utils/constants'
import Button from 'primevue/button'
import Tag from 'primevue/tag'

const clinicStore = useClinicStore()
const toast = useToast()
const isRedirecting = ref(false)

onMounted(() => {
  clinicStore.fetchClinic()
})

async function startCheckout() {
  isRedirecting.value = true
  try {
    const res = await billingService.createCheckout()
    const url = res.data.data.checkout_url
    window.location.href = url
  } catch (err: any) {
    toast.add({ severity: 'error', summary: 'Hata', detail: err.response?.data?.message || 'Ödeme sayfası oluşturulamadı', life: 4000 })
    isRedirecting.value = false
  }
}
</script>

<template>
  <div class="billing-page">
    <div class="page-header">
      <h1>Abonelik & Ödeme</h1>
    </div>

    <div class="billing-grid">
      <!-- Current Status -->
      <div class="card billing-status-card">
        <h3>Mevcut Abonelik</h3>
        <div class="status-display">
          <Tag
            v-if="clinicStore.clinic"
            :value="SUBSCRIPTION_LABELS[clinicStore.clinic.subscription_status]"
            :severity="SUBSCRIPTION_SEVERITY[clinicStore.clinic.subscription_status] as any"
            rounded
            class="status-tag"
          />
        </div>
        <p v-if="clinicStore.clinic?.subscription_plan" class="plan-info">
          Plan: <strong>{{ clinicStore.clinic.subscription_plan }}</strong>
        </p>
      </div>

      <!-- Plan Card -->
      <div class="card plan-card">
        <div class="plan-badge">ÖNERİLEN</div>
        <h3>Pro Plan</h3>
        <div class="plan-price">
          <span class="price-amount">$49</span>
          <span class="price-period">/ay</span>
        </div>
        <ul class="plan-features">
          <li><i class="pi pi-check"></i> Sınırsız anket oluşturma</li>
          <li><i class="pi pi-check"></i> SMS & e-posta bildirimleri</li>
          <li><i class="pi pi-check"></i> Doktor performans raporları</li>
          <li><i class="pi pi-check"></i> Sınırsız doktor ekleme</li>
          <li><i class="pi pi-check"></i> 7/24 destek</li>
        </ul>
        <Button
          :label="clinicStore.clinic?.subscription_status === 'active' ? 'Abonelik Aktif' : 'Abone Ol'"
          icon="pi pi-credit-card"
          class="w-full checkout-btn"
          :loading="isRedirecting"
          :disabled="clinicStore.clinic?.subscription_status === 'active'"
          @click="startCheckout"
          size="large"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.billing-page {
  animation: countUp 0.4s ease-out;
}

.billing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 1.5rem;
}

.billing-status-card h3 {
  font-size: var(--font-size-base);
  font-weight: 600;
  margin-bottom: 1rem;
}

.status-display {
  margin-bottom: 0.75rem;
}

.status-tag {
  font-size: var(--font-size-sm) !important;
  padding: 4px 16px !important;
}

.plan-info {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.plan-card {
  position: relative;
  border: 2px solid var(--primary);
  text-align: center;
  padding: 2rem;
}

.plan-badge {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--primary);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 3px 12px;
  border-radius: 9999px;
}

.plan-card h3 {
  font-size: var(--font-size-xl);
  font-weight: 700;
  margin-bottom: 0.5rem;
  margin-top: 0.5rem;
}

.plan-price {
  margin-bottom: 1.5rem;
}

.price-amount {
  font-size: 2.5rem;
  font-weight: 800;
  color: var(--text-color);
}

.price-period {
  font-size: var(--font-size-base);
  color: var(--text-secondary);
}

.plan-features {
  list-style: none;
  text-align: left;
  margin-bottom: 1.5rem;
}

.plan-features li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0;
  font-size: var(--font-size-sm);
  color: var(--text-color);
}

.plan-features i {
  color: var(--success);
  font-size: 0.8rem;
}

.checkout-btn {
  height: 48px;
  font-size: var(--font-size-base);
}

.w-full { width: 100%; }
</style>
