# 📦 Logify - AI-Driven Supply Chain Optimization

Logify adalah sistem optimisasi rantai pasok (*supply chain*) berbasis AI yang memprediksi permintaan produk regional dan memberikan rekomendasi distribusi inventaris berdasarkan pola penjualan serta wawasan demografis.

---

## Fitur Utama

1. **Demand Forecasting & Prediction**: Memprediksi permintaan produk secara regional menggunakan machine learning (XGBoost) untuk mencegah *stockout* atau *overstock*.
2. **Warehouse / Region Segmentation**: Melakukan pengelompokan wilayah (clustering menggunakan K-Means) untuk memahami profil demografis dan performa penjualan di setiap region.
3. **Market Basket Analysis (Apriori)**: Menganalisis asosiasi produk yang sering dibeli bersamaan untuk rekomendasi *bundling* produk regional.
4. **Generative AI Insights**: Menghasilkan analisis naratif otomatis dalam bahasa Indonesia menggunakan Google Gemini API berdasarkan data performa logistik.
5. **Human-in-the-Loop Approval Workflow**: Memfasilitasi manajer rantai pasok untuk meninjau, menyetujui, merevisi, atau menolak rekomendasi distribusi stok dengan *audit trail* yang tercatat.

---

## Anggota Kelompok

* **Valereo Jibril Al Buchori (18223030)**
* **Desati Dinda Saraswati (18223110)**
* **Anggita Najmi Layali (18223122)**
* **Muhammad Azizdzaki Khrisnanurmuflih (18223128)**
* **Geraldo Linggom Samuel Tampubolon (18223136)**

---

## How to Run

Karena aplikasi ini tidak di-deploy secara publik, berikut langkah-langkah untuk menjalankannya di lingkungan lokal (*local development*):

### Prerequisites
Pastikan Anda sudah menginstal:
* [Python 3.9+](https://www.python.org/downloads/)
* [Node.js 18+](https://nodejs.org/)
* Git

---

### 1. Menjalankan Backend (FastAPI)

1. Masuk ke direktori backend:
   ```bash
   cd Logify/backend
   ```
2. Buat dan aktifkan virtual environment:
   * **Windows (PowerShell/CMD):**
     ```powershell
     python -m venv venv
     .\venv\Scripts\activate
     ```
   * **macOS/Linux:**
     ```bash
     python -m venv venv
     source venv/bin/activate
     ```
3. Instal seluruh dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Salin file `.env.example` menjadi `.env` dan lengkapi konfigurasi variabel lingkungan yang dibutuhkan (seperti database URL dan Gemini API Key):
   * **Windows:**
     ```powershell
     copy .env.example .env
     ```
   * **macOS/Linux:**
     ```bash
     cp .env.example .env
     ```
5. Jalankan server backend menggunakan Uvicorn:
   ```bash
   python -m uvicorn main:app --reload --port 8000
   ```
   * *Backend API akan berjalan di:* `http://localhost:8000`
   * *Dokumentasi Swagger UI:* `http://localhost:8000/api/docs`

---

### 2. Menjalankan Frontend (Next.js)

1. Buka terminal baru dan masuk ke direktori frontend:
   ```bash
   cd Logify/frontend
   ```
2. Instal semua dependencies node package:
   ```bash
   npm install
   ```
3. Jalankan server Next.js untuk tahap pengembangan:
   ```bash
   npm run dev
   ```
   * *Frontend akan berjalan di:* `http://localhost:3000`
   * Buka browser favorit Anda dan akses `http://localhost:3000`.
