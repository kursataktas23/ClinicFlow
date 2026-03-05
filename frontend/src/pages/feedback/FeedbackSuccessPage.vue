<template>
  <div class="success-page">
    <div class="success-card">
      <div class="success-icon">
        <svg viewBox="0 0 52 52" class="checkmark-svg">
          <circle cx="26" cy="26" r="25" fill="none" class="checkmark-circle" />
          <path fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" class="checkmark-check" />
        </svg>
      </div>
      <h1>Teşekkürler!</h1>
      <p>Geri bildiriminiz başarıyla gönderildi.</p>
      <span class="close-note">Bu sayfayı güvenle kapatabilirsiniz.</span>
    </div>
  </div>
</template>

<style scoped>
.success-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 1rem;
}

.success-card {
  background: var(--surface);
  border-radius: var(--radius-xl);
  padding: 3rem 2.5rem;
  width: 100%;
  max-width: 400px;
  text-align: center;
  box-shadow: var(--shadow-xl);
}

.success-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 1.5rem;
}

.checkmark-svg {
  width: 80px;
  height: 80px;
}

.checkmark-circle {
  stroke: var(--success);
  stroke-width: 2;
  stroke-dasharray: 166;
  stroke-dashoffset: 166;
  animation: stroke 0.6s ease-in-out forwards;
}

.checkmark-check {
  stroke: var(--success);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 48;
  stroke-dashoffset: 48;
  animation: stroke 0.3s ease-in-out 0.4s forwards;
}

@keyframes stroke {
  100% { stroke-dashoffset: 0; }
}

h1 {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  margin-bottom: 0.5rem;
  color: var(--text-color);
}

p {
  color: var(--text-secondary);
  font-size: var(--font-size-base);
  margin-bottom: 1.5rem;
}

.close-note {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}
</style>
