# ClinicFlow 🚀

ClinicFlow, kliniklere özel geliştirilmiş, geri bildirim toplama ve AI tabanlı veri analizi sunan kapsamlı bir **Multi-tenant SaaS** platformudur.

## 🌟 Öne Çıkan Özellikler

*   **Çoklu Kiracılık (Multi-tenancy):** Her klinik için izole veri yapısı.
*   **AI Yanıt Analizi:** Google Gemini AI ile gelen geri bildirimlerin otomatik özetlenmesi, duygu analizi ve risk tespiti.
*   **Abonelik Yönetimi:** Stripe entegrasyonu ile tam otomatik ödeme ve paket yönetimi.
*   **Gelişmiş Anket Motoru:** Özelleştirilebilir anketler ve hasta yolculuğu takibi.
*   **Kuyruk Yönetimi (Queues):** E-posta ve SMS gönderimi için BullMQ tabanlı arka plan işleme sistemi.
*   **Klinik Yönetim Paneli:** Doktor bazlı raporlama, hasta listeleri ve AI içgörüleri.

## 🛠 Teknoloji Yığını

*   **Backend:** Node.js (Express), PostgreSQL (pg), Redis (ioredis), BullMQ.
*   **Frontend:** Vue.js 3, Vite, Pinia, PrimeVue (Aura).
*   **AI:** Google Gemini Pro.
*   **Ödeme:** Stripe API.
*   **İletişim:** Twilio (SMS), Nodemailer (Email).

---

## 🚀 Kurulum Adımları

### 1. Gereksinimler
*   Node.js (v20+)
*   Docker & Docker Compose (Opsiyonel ama tavsiye edilir)
*   PostgreSQL & Redis

### 2. Projeyi Klonlayın
```bash
git clone <repo-url>
cd ClinicFlow
```

### 3. Bağımlılıkları Yükleyin
```bash
# Backend bağımlılıkları
npm install

# Frontend bağımlılıkları
cd frontend
npm install
cd ..
```

### 4. Çevre Değişkenleri (.env)
`.env.example` dosyasını `.env` olarak kopyalayın ve gerekli anahtarları (Stripe, Twilio, Gemini) doldurun.
```bash
cp .env.example .env
```

### 5. Veritabanı Kurulumu
Migrations ve seed verilerini çalıştırın:
```bash
npm run migrate
npm run seed
```

---

## 🏃‍♂️ Çalıştırma

### Docker ile (Önerilen)
Tüm servisleri (API, Worker, Postgres, Redis) tek komutla ayağa kaldırın:
```bash
docker-compose up -d
```

### Manuel Çalıştırma
Üç ayrı terminalde şu komutları çalıştırın:

1.  **Backend (API):** `npm run dev`
2.  **Worker (Kuyruklar):** `npm run worker:dev`
3.  **Frontend:** `cd frontend && npm run dev`

---

## 🏗 Mimari Detaylar

### Arka Plan İşleri (Worker & Queues)
Proje, zamana duyarlı işlemleri (Email gönderimi, AI analizi vb.) ana thread'i bloklamadan yönetmek için **BullMQ** kullanır.
*   **Redis:** Kuyruk verilerinin saklandığı yerdir.
*   **src/worker.js:** Kuyruktaki işleri işleyen ana yapıdır.
*   **Süreç:** API bir işi kuyruğa ekler (`addJob`), Worker bu işi alır ve sonuçlandırır.

### Modüler Yapı
Backend `src/modules` altında toplanmıştır:
*   `auth`: Giriş ve kayıt işlemleri.
*   `ai-insights`: Yapay zeka analizleri ve alertler.
*   `patient`: Hasta yönetimi ve geçmişi.
*   `survey`: Anket oluşturma ve dağıtım.
*   `report`: İstatistikler ve dashboard verileri.

---

## 🧪 Testler
Birim ve entegrasyon testlerini çalıştırmak için:
```bash
npm test
```

## 📚 API Dokümantasyonu
API uç noktalarını test etmek için `bruno/` klasöründeki Bruno koleksiyonunu kullanabilirsiniz.

---

## 📄 Lisans
Bu proje özel mülkiyet altındadır. İzinsiz kopyalanamaz veya dağıtılamaz.
