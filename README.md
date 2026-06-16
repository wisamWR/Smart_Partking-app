# Smart Parking Detection

Proyek ini adalah sistem Smart Parking Detection berbasis web dengan backend FastAPI dan frontend Next.js. Aplikasi ini menampilkan status slot parkir secara real-time, mendukung ingestion data dari perangkat seperti Jetson Nano, serta menyediakan dashboard admin untuk laporan dan manajemen slot.

## Fitur Utama

- Backend FastAPI dengan API REST dan WebSocket real-time
- Frontend Next.js untuk halaman publik dan dashboard admin
- Autentikasi admin berbasis JWT
- API key untuk ingest data perangkat (Jetson Nano)
- Penyimpanan histori perubahan status slot parkir
- Endpoint laporan export CSV
- Database SQLite fallback dengan dukungan PostgreSQL melalui `DATABASE_URL`

## Struktur Proyek

- `backend/` : aplikasi backend FastAPI
  - `main.py` : entry-point FastAPI, WebSocket, dan lifespan app
  - `config.py` : konfigurasi environment dan CORS
  - `database.py` : engine SQLAlchemy dan session
  - `routers/` : endpoint API untuk auth, parking, ingest, reports, slots
  - `models/` : definisi model database untuk slot, histori, dan user
  - `schemas/` : validasi payload dan response model Pydantic
  - `services/` : dummy data generator dan WebSocket manager
- `frontend/` : aplikasi frontend Next.js
  - `app/` : halaman publik dan halaman admin
  - `components/` : komponen UI reusable
  - `lib/` : helper API dan socket
  - `types/` : tipe TypeScript frontend
- `docs/` : dokumentasi desain dan deskripsi sistem

## Persyaratan

- Python 3.10+
- Node.js 20+ atau setara
- PostgreSQL untuk deployment production (opsional, default SQLite untuk development)

## Setup Backend

1. Masuk ke direktori proyek:

   ```bash
   cd c:\Users\wisam\Documents\All_tugas\Sem4\Supervisi\web-deploy
   ```

2. Aktifkan virtual environment Python:

   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

3. Instal dependensi backend:

   ```bash
   pip install -r backend/requirements.txt
   ```

4. Buat file `.env` di folder `backend/` jika ingin menyesuaikan konfigurasi:

   ```text
   DATABASE_URL=sqlite:///./parking.db
   JWT_SECRET=super-secret-key-for-jwt-tokens-smart-parking
   ACCESS_TOKEN_EXPIRE_MINUTES=1440
   API_KEY=jetson_nano_api_key_secret_2026
   CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
   ```

5. Jalankan server backend:

   ```bash
   python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
   ```

6. Backend akan membuat tabel database otomatis saat pertama kali dijalankan.

## Setup Frontend

1. Masuk ke direktori frontend:

   ```bash
   cd frontend
   ```

2. Instal dependensi frontend:

   ```bash
   npm install
   ```

3. Jalankan development server:

   ```bash
   npm run dev
   ```

4. Buka browser di:

   ```text
   http://localhost:3000
   ```

## Cara Menggunakan

### Akses Publik

- Halaman utama frontend menampilkan status ketersediaan parkir secara real-time.
- Data real-time diambil dari WebSocket backend di `ws://127.0.0.1:8000/ws/parking`.

### Login Admin

- Endpoint login admin: `POST /api/auth/login`
- Akun admin akan otomatis disiapkan saat pertama akses jika tabel user kosong:
  - Email: `admin@parking.com`
  - Password: `admin123`

### Endpoint API Penting

- `GET /api/parking/status` : status ringkasan slot parkir
- `POST /api/ingest` : ingest data slot parkir dari perangkat dengan header `X-API-Key`
- `GET /api/reports` : log histori perubahan status slot (butuh JWT admin)
- `GET /api/reports/trend` : tren okupansi slot (butuh JWT admin)
- `GET /api/reports/export` : unduh CSV histori parkir (butuh JWT admin)
- `GET /api/slots` : daftar slot parkir terdaftar (butuh JWT admin)
- `POST /api/slots` : tambah slot baru (butuh JWT admin)
- `PUT /api/slots/{slot_id}` : update slot (butuh JWT admin)
- `DELETE /api/slots/{slot_id}` : hapus slot (butuh JWT admin)

## Autentikasi & Keamanan

- Admin login menggunakan JWT Bearer token.
- API ingestion menggunakan header `X-API-Key` untuk validasi perangkat.
- Batas nilai konfigurasi dapat diatur lewat file `.env` di folder `backend/`.

## Notes

- Secara default backend menggunakan SQLite (`parking.db`) sebagai fallback.
- Untuk produksi, ganti `DATABASE_URL` ke koneksi PostgreSQL.
- WebSocket backend menjaga koneksi real-time untuk pembaruan slot dari backend ke frontend.

## Tips Pengembangan

- Jalankan backend dan frontend secara bersamaan di terminal terpisah.
- Pastikan `CORS_ORIGINS` di `backend/.env` memuat asal `http://localhost:3000`.
- Jika ingin membangun frontend production, gunakan `npm run build` dan `npm run start`.

## Lisensi

Dokumentasi dan komponen proyek ini disusun untuk keperluan pengembangan sistem Smart Parking Detection.
