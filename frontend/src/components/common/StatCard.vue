<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{
  title: string
  value: number | string | null
  icon: string
  severity?: 'primary' | 'success' | 'warning' | 'danger'
  suffix?: string
  trend?: number | null
}>()

const displayValue = ref(0)
const isAnimated = ref(false)

const severityColor = computed(() => {
  const map: Record<string, string> = {
    primary: 'var(--primary)',
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
  }
  return map[props.severity || 'primary']
})

const severityBg = computed(() => {
  const map: Record<string, string> = {
    primary: 'var(--primary-light)',
    success: 'var(--success-light)',
    warning: 'var(--warning-light)',
    danger: 'var(--danger-light)',
  }
  return map[props.severity || 'primary']
})

onMounted(() => {
  if (typeof props.value === 'number') {
    const target = props.value
    const duration = 800
    const steps = 40
    const increment = target / steps
    let current = 0
    const timer = setInterval(() => {
      current += increment
      if (current >= target) {
        displayValue.value = target
        isAnimated.value = true
        clearInterval(timer)
      } else {
        displayValue.value = Math.round(current * 10) / 10
      }
    }, duration / steps)
  }
})
</script>

<template>
  <div class="stat-card card-elevated">
    <div class="stat-icon-wrap" :style="{ background: severityBg, color: severityColor }">
      <i :class="icon"></i>
    </div>
    <div class="stat-body">
      <span class="stat-title">{{ title }}</span>
      <div class="stat-value-row">
        <span class="stat-value">
          <template v-if="typeof value === 'number'">
            {{ isAnimated ? value : displayValue }}
          </template>
          <template v-else>{{ value ?? '—' }}</template>
          <span v-if="suffix" class="stat-suffix">{{ suffix }}</span>
        </span>
        <span v-if="trend != null" class="stat-trend" :class="trend >= 0 ? 'trend-up' : 'trend-down'">
          <i :class="trend >= 0 ? 'pi pi-arrow-up' : 'pi pi-arrow-down'"></i>
          {{ Math.abs(trend) }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.25rem;
}

.stat-icon-wrap {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.stat-body {
  flex: 1;
  min-width: 0;
}

.stat-title {
  font-size: var(--font-size-xs);
  font-weight: 500;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.stat-value-row {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.stat-value {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--text-color);
  line-height: 1.2;
}

.stat-suffix {
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--text-secondary);
  margin-left: 2px;
}

.stat-trend {
  font-size: var(--font-size-xs);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 6px;
  border-radius: 9999px;
}

.stat-trend i {
  font-size: 10px;
}

.trend-up {
  background: var(--success-light);
  color: var(--success-dark);
}

.trend-down {
  background: var(--danger-light);
  color: var(--danger-dark);
}
</style>
