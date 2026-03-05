<template>
  <div class="error-page">
    <div class="error-card">
      <div class="error-icon"><i class="pi pi-search"></i></div>
      <h1>404</h1>
      <p>Aradığınız sayfa bulunamadı.</p>
      <router-link to="/dashboard" class="error-link">Dashboard'a Dön</router-link>
    </div>
  </div>
</template>
<style scoped>
.error-page { min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); }
.error-card { text-align:center; padding:3rem 2rem; }
.error-icon { font-size:3rem; color:var(--warning); margin-bottom:1rem; }
h1 { font-size:4rem; font-weight:800; color:var(--text-color); margin-bottom:0.5rem; }
p { color:var(--text-secondary); margin-bottom:1.5rem; }
.error-link { font-weight:600; color:var(--primary); }
</style>
