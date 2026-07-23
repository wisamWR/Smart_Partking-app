# Smart Parking Detection - Website System Description

## Gambaran Umum

Website Smart Parking Detection adalah sistem berbasis web yang menampilkan informasi ketersediaan slot parkir secara real-time. Website ini dirancang sebagai antarmuka utama yang menghubungkan output sistem deteksi dari perangkat Jetson Nano dengan pengguna akhir - baik publik maupun pengelola parkiran.

Website ini berfungsi sebagai **presentation layer** dari keseluruhan sistem. Seluruh proses inferensi dan deteksi dijalankan sepenuhnya di sisi perangkat (Jetson Nano), sementara website hanya menerima output berupa status slot parkir, menyimpannya, dan menampilkannya kepada pengguna dalam bentuk yang informatif dan mudah dipahami.

---

## Tujuan Website

- Menampilkan status ketersediaan slot parkir secara real-time kepada publik tanpa perlu login
- Menyediakan dashboard monitoring dan manajemen bagi pengelola parkiran
- Menyimpan data historis penggunaan parkiran untuk keperluan laporan dan analisis
- Menyediakan endpoint API yang siap menerima data dari perangkat Jetson Nano saat sistem penuh terhubung

---

## Arsitektur Website

```
[Jetson Nano] ──HTTP/WebSocket──▶ [Backend API - FastAPI]
                                          │
                              ┌───────────┼───────────┐
                              ▼           ▼           ▼
                        [PostgreSQL]  [WebSocket]  [REST API]
                                          │
                              ┌───────────┴───────────┐
                              ▼                       ▼
                    [Halaman Publik]         [Dashboard Admin]
                    (Next.js - User)         (Next.js - Admin)
```

> **Catatan:** Selama fase pengembangan awal, data dari Jetson Nano digantikan oleh **dummy data** yang di-generate oleh backend. Saat perangkat siap, hanya endpoint penerima data yang perlu disambungkan tanpa mengubah struktur frontend.

---

## Tech Stack

### Frontend

| Teknologi        | Versi  | Fungsi                                                         |
| ---------------- | ------ | -------------------------------------------------------------- |
| Next.js          | 14+    | Framework React untuk routing, SSR, dan halaman publik + admin |
| React            | 18+    | Library UI utama                                               |
| Tailwind CSS     | 3+     | Styling dan desain komponen                                    |
| shadcn/ui        | Latest | Komponen UI siap pakai (card, table, badge, dsb.)              |
| Recharts         | Latest | Visualisasi data dan grafik laporan                            |
| Socket.IO Client | Latest | Koneksi real-time ke backend untuk update status slot          |

### Backend

| Teknologi               | Versi  | Fungsi                                            |
| ----------------------- | ------ | ------------------------------------------------- |
| Python                  | 3.10+  | Bahasa utama backend                              |
| FastAPI                 | Latest | Framework API utama, performa tinggi, async-ready |
| WebSocket (via FastAPI) | -      | Push update real-time ke frontend                 |
| Uvicorn                 | Latest | ASGI server untuk menjalankan FastAPI             |
| SQLAlchemy              | 2.0+   | ORM untuk interaksi dengan database               |
| Alembic                 | Latest | Migrasi database                                  |
| Pydantic                | v2     | Validasi data dan schema API                      |

### Database

| Teknologi  | Fungsi                                                            |
| ---------- | ----------------------------------------------------------------- |
| PostgreSQL | Database utama untuk menyimpan data slot, histori, dan akun admin |

### Keamanan & Autentikasi

| Teknologi            | Fungsi                                                          |
| -------------------- | --------------------------------------------------------------- |
| JWT (JSON Web Token) | Autentikasi sesi admin                                          |
| API Key              | Autentikasi perangkat Jetson Nano saat mengirim data ke backend |
| bcrypt               | Hashing password akun admin                                     |

---

## Struktur Halaman

### Sisi Publik (User - tanpa login)

#### 1. Halaman Utama - Ketersediaan Parkir (`/`)

Halaman utama yang dapat diakses siapa saja. Menampilkan:

- **Peta/grid visual slot parkir** - representasi visual seluruh slot dengan warna berbeda berdasarkan status (tersedia / terisi)
- **Ringkasan kapasitas** - total slot, slot tersedia, slot terisi dalam bentuk angka dan persentase
- **Indikator status real-time** - update otomatis via WebSocket tanpa perlu refresh halaman
- **Timestamp terakhir update** - menampilkan waktu terakhir data diperbarui dari perangkat

---

### Sisi Manajemen (Admin - wajib login)

#### 2. Halaman Login Admin (`/admin/login`)

- Form login dengan email dan password
- Validasi sesi menggunakan JWT
- Redirect otomatis ke dashboard setelah login berhasil

#### 3. Dashboard Monitoring (`/admin/dashboard`)

Halaman utama admin setelah login. Menampilkan:

- **Overview real-time** - status semua slot parkir identik dengan halaman publik namun dengan tambahan informasi teknis
- **Statistik hari ini** - total kendaraan masuk, rata-rata durasi parkir, jam tersibuk
- **Grafik okupansi harian** - chart yang menampilkan fluktuasi penggunaan slot sepanjang hari
- **Status koneksi perangkat** - indikator apakah Jetson Nano sedang aktif mengirim data atau tidak

#### 4. Halaman Laporan (`/admin/reports`)

- **Filter rentang waktu** - pilih tanggal mulai dan akhir untuk laporan
- **Tabel data historis** - daftar lengkap log penggunaan slot parkir berdasarkan waktu
- **Grafik tren** - visualisasi tren penggunaan mingguan dan bulanan
- **Export laporan** - unduh data dalam format CSV

#### 5. Halaman Manajemen Slot (`/admin/slots`)

- Daftar semua slot parkir yang terdaftar di sistem
- Kemampuan untuk menambah, mengedit nama/label slot, atau menonaktifkan slot tertentu
- Konfigurasi layout denah parkiran

---

## Struktur Direktori Project

```
smart-parking-website/
│
├── frontend/                        # Next.js App
│   ├── app/
│   │   ├── page.tsx                 # Halaman publik (ketersediaan slot)
│   │   ├── layout.tsx               # Layout utama
│   │   └── admin/
│   │       ├── login/
│   │       │   └── page.tsx         # Halaman login admin
│   │       ├── dashboard/
│   │       │   └── page.tsx         # Dashboard monitoring
│   │       ├── reports/
│   │       │   └── page.tsx         # Laporan & statistik
│   │       └── slots/
│   │           └── page.tsx         # Manajemen slot parkir
│   │
│   ├── components/
│   │   ├── ParkingGrid.tsx          # Visualisasi grid slot parkir
│   │   ├── SlotCard.tsx             # Kartu status per slot
│   │   ├── OccupancyChart.tsx       # Grafik okupansi
│   │   ├── StatsCard.tsx            # Kartu ringkasan statistik
│   │   ├── DeviceStatus.tsx         # Indikator status koneksi perangkat
│   │   └── ReportTable.tsx          # Tabel data historis
│   │
│   ├── lib/
│   │   ├── api.ts                   # Fungsi pemanggilan REST API backend
│   │   └── socket.ts                # Konfigurasi koneksi WebSocket
│   │
│   └── types/
│       └── parking.ts               # TypeScript types & interfaces
│
└── backend/                         # FastAPI App
    ├── main.py                      # Entry point aplikasi
    ├── config.py                    # Konfigurasi environment & database
    │
    ├── routers/
    │   ├── parking.py               # Endpoint status slot (GET)
    │   ├── ingest.py                # Endpoint penerima data dari Jetson Nano (POST)
    │   ├── reports.py               # Endpoint data historis & laporan
    │   ├── slots.py                 # Endpoint manajemen konfigurasi slot
    │   └── auth.py                  # Endpoint login & autentikasi admin
    │
    ├── models/
    │   ├── parking.py               # Model database slot parkir
    │   ├── history.py               # Model database histori penggunaan
    │   └── user.py                  # Model database akun admin
    │
    ├── schemas/
    │   ├── parking.py               # Pydantic schema untuk response API
    │   └── auth.py                  # Pydantic schema untuk login
    │
    ├── services/
    │   ├── dummy_data.py            # Generator dummy data (fase development)
    │   └── websocket_manager.py     # Manager koneksi WebSocket ke frontend
    │
    └── database.py                  # Konfigurasi koneksi PostgreSQL
```

---

## Alur Data

### Fase Development (Dummy Data)

```
Backend (dummy_data.py)
    │
    ▼ generate data tiap N detik
WebSocket Manager
    │
    ▼ push ke semua client terhubung
Frontend (Next.js)
    │
    ▼ update UI secara real-time
```

### Fase Production (Jetson Nano Terhubung)

```
Jetson Nano (TensorRT inference)
    │
    ▼ POST /api/ingest  [dilindungi API Key]
Backend FastAPI
    │
    ├──▶ Simpan ke PostgreSQL
    │
    └──▶ WebSocket Manager ──▶ Frontend (Next.js)
```

---

## API Endpoint (Ringkasan)

| Method | Endpoint              | Akses     | Deskripsi                                 |
| ------ | --------------------- | --------- | ----------------------------------------- |
| `GET`  | `/api/parking/status` | Publik    | Ambil status semua slot saat ini          |
| `POST` | `/api/ingest`         | API Key   | Terima data deteksi dari Jetson Nano      |
| `GET`  | `/api/reports`        | Admin JWT | Ambil data historis dengan filter tanggal |
| `GET`  | `/api/reports/export` | Admin JWT | Export laporan ke CSV                     |
| `GET`  | `/api/slots`          | Admin JWT | Daftar konfigurasi slot parkir            |
| `POST` | `/api/slots`          | Admin JWT | Tambah slot baru                          |
| `PUT`  | `/api/slots/{id}`     | Admin JWT | Edit konfigurasi slot                     |
| `POST` | `/api/auth/login`     | Publik    | Login admin, return JWT                   |
| `WS`   | `/ws/parking`         | Publik    | WebSocket stream status slot real-time    |

---

## Format Data dari Jetson Nano (Kontrak API)

Perangkat Jetson Nano mengirim data ke endpoint `/api/ingest` dalam format berikut:

```json
{
  "device_id": "jetson-nano-01",
  "timestamp": "2026-05-23T10:30:00Z",
  "slots": [
    { "slot_id": "A1", "status": "occupied" },
    { "slot_id": "A2", "status": "available" },
    { "slot_id": "A3", "status": "occupied" }
  ]
}
```

Format ini sudah didefinisikan sejak awal sehingga dummy data di fase development menggunakan struktur yang identik, memastikan transisi ke perangkat nyata tidak memerlukan perubahan pada kode frontend maupun logika backend.

---

## Fase Pengembangan

| Fase       | Fokus                                                       | Status            |
| ---------- | ----------------------------------------------------------- | ----------------- |
| **Fase 1** | Setup project, struktur folder, konfigurasi database        | Akan dikerjakan   |
| **Fase 2** | Backend API + dummy data generator + WebSocket              | Akan dikerjakan   |
| **Fase 3** | Frontend halaman publik (tampilan slot real-time)           | Akan dikerjakan   |
| **Fase 4** | Frontend halaman admin (dashboard, laporan, manajemen slot) | Akan dikerjakan   |
| **Fase 5** | Autentikasi admin + keamanan API Key                        | Akan dikerjakan   |
| **Fase 6** | Integrasi dengan Jetson Nano (ganti dummy → real data)      | Menunggu hardware |

---

_Dokumen ini mencakup deskripsi website semata. Sistem deteksi pada Jetson Nano, konfigurasi TensorRT, dan pipeline kamera dibahas pada dokumen terpisah._
