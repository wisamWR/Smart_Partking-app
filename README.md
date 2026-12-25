<p align="center">
  <img src="docs/asset/logo_DinusPark.png" alt="DinusPark Logo" width="200" />
</p>

<h1 align="center">DinusPark - Smart Parking Detection</h1>

<p align="center">
  Sistem deteksi parkir cerdas berbasis AI menggunakan YOLOv8 + TensorRT pada NVIDIA Jetson Nano dengan dashboard web real-time.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.2-black?logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/TensorRT-8.2-76B900?logo=nvidia" alt="TensorRT" />
  <img src="https://img.shields.io/badge/YOLOv8-Ultralytics-FF6F00" alt="YOLOv8" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase" alt="Supabase" />
</p>

---

## Demo Video

### 1. Interface (User)

Tampilan dashboard publik yang menampilkan ketersediaan slot parkir secara real-time, peta interaktif lokasi parkir, dan informasi zona parkir.

<video src="https://github.com/user-attachments/assets/2f900ec9-8527-488b-b9f6-888e9b89413a" controls="controls" style="max-width: 100%;"></video>

### 2. Interface (Admin)

Dashboard admin untuk manajemen parkir meliputi monitoring semua CCTV, laporan okupansi, export data CSV, dan manajemen slot parkir.

<video src="https://github.com/user-attachments/assets/8f3a6d9a-302c-4ec9-968c-b4f7b1ba0081" controls="controls" style="max-width: 100%;"></video>

### 3. Live Monitoring Action

Demonstrasi deteksi kendaraan secara real-time melalui CCTV yang terhubung ke Jetson Nano. Menampilkan live MJPEG stream dengan status slot yang berubah otomatis saat kendaraan masuk/keluar area parkir.

<video src="https://github.com/user-attachments/assets/9b70f96b-6a2b-49d6-bc3c-7da590148b32" controls="controls" style="max-width: 100%;"></video>

### 4. Test Model Streamlit

Pengujian model YOLOv8 menggunakan Streamlit untuk validasi akurasi deteksi kendaraan pada berbagai kondisi pencahayaan dan sudut kamera.

<video src="https://github.com/user-attachments/assets/e3495906-faab-4238-aac7-dd3d5a92cc6f" controls="controls" style="max-width: 100%;"></video>

---

## Tech Stack

### Edge Device (Jetson Nano)

| Teknologi | Fungsi |
|-----------|--------|
| **NVIDIA Jetson Nano** | Edge computing device untuk inferensi AI |
| **YOLOv8n** | Model deteksi kendaraan (Ultralytics) |
| **TensorRT 8.2** | Optimasi inferensi GPU (FP16) |
| **PyCUDA** | Interface Python untuk CUDA |
| **OpenCV 4.1** | Capture kamera & image processing |
| **MJPEG Streaming** | Live video stream via HTTP |

### Backend

| Teknologi | Fungsi |
|-----------|--------|
| **FastAPI** | REST API & WebSocket server |
| **SQLAlchemy** | ORM database |
| **Supabase (PostgreSQL)** | Cloud database production |
| **JWT (python-jose)** | Autentikasi admin |
| **Uvicorn** | ASGI server |
| **Pydantic** | Validasi data & schema |

### Frontend

| Teknologi | Fungsi |
|-----------|--------|
| **Next.js 16** | React framework (App Router + Turbopack) |
| **React 19** | UI library dengan React Compiler |
| **TypeScript** | Type-safe development |
| **Tailwind CSS 4** | Utility-first styling |
| **Leaflet** | Peta interaktif lokasi parkir |
| **Lucide Icons** | Icon library |
| **WebSocket** | Real-time update dari backend |

---

## Arsitektur Sistem

```mermaid
flowchart TB
    CAM[USB Webcam]:::hw --> JETSON

    subgraph JETSON[NVIDIA Jetson Nano]
        YOLO[YOLOv8n + TensorRT]
        MJPEG[MJPEG Stream :9090]
        YOLO --> MJPEG
    end

    JETSON -- "REST API\nPOST /api" --> BACKEND

    subgraph BACKEND[FastAPI Server :8000]
        API[REST API]
        WS[WebSocket /ws/parking]
        AUTH[JWT Auth]
    end

    BACKEND <--> DB[(Supabase\nPostgreSQL)]

    BACKEND -- "WebSocket + Polling" --> FRONTEND

    subgraph FRONTEND[Next.js App :3000]
        USER[User Dashboard\nPublic]
        ADMIN[Admin Dashboard\nJWT Protected]
    end

    MJPEG -- "Live Stream" --> ADMIN

    classDef hw fill:#f59e0b,stroke:#d97706,color:#fff
```

### Alur Data

1. **Capture**, Webcam mengirim frame ke Jetson Nano
2. **Inference**, YOLOv8n (TensorRT FP16) mendeteksi kendaraan di setiap slot ROI
3. **Ingest**, Hasil deteksi dikirim ke backend via REST API setiap 2 detik
4. **Broadcast**, Backend menyimpan ke database dan broadcast status via WebSocket
5. **Display**, Frontend menerima update real-time dan menampilkan status slot
6. **Stream**, Admin dapat melihat live MJPEG stream langsung dari Jetson

---

## Arsitektur Database

```mermaid
erDiagram
    zones ||--o{ parking_slots : "has many"
    parking_slots ||--o{ parking_history : "logs"
    device_status }o--|| zones : "tracks"

    zones {
        string id PK "e.g. case-1, case-2"
        string name "Nama zona"
        string block "Blok parkir"
        string icon "Lucide icon key"
        integer capacity "Kapasitas slot"
        float lat "Latitude"
        float lng "Longitude"
        string sub_area "Sub-area"
        string device_id UK "ID perangkat Jetson"
        string camera_slug UK "Slug untuk route CCTV"
        string stream_url "URL MJPEG stream"
    }

    parking_slots {
        string slot_id PK "e.g. S1, C2-S1"
        string status "available | occupied"
        datetime updated_at "Auto-update"
        string zone_id FK "Referensi ke zones"
        float coord_x "Koordinat X (0-1)"
        float coord_y "Koordinat Y (0-1)"
        json roi_polygon "Polygon ROI normalized"
    }

    parking_history {
        integer id PK "Auto-increment"
        string slot_id "Slot yang dicatat"
        string status "Status saat itu"
        datetime timestamp "Waktu perubahan"
    }

    device_status {
        string device_id PK "ID perangkat"
        datetime last_seen "Heartbeat terakhir"
        integer entered "Kendaraan masuk hari ini"
        integer exited "Kendaraan keluar hari ini"
    }

    parking_admins {
        integer id PK "Auto-increment"
        string email UK "Email admin"
        string hashed_password "Bcrypt hash"
        boolean is_active "Status akun"
    }
```

### Penjelasan Tabel

| Tabel | Fungsi |
|-------|--------|
| **zones** | Menyimpan informasi zona parkir (lokasi, kapasitas, konfigurasi stream). Setiap zona terhubung ke satu perangkat Jetson melalui `device_id`. |
| **parking_slots** | Slot parkir individual dengan status real-time. Menyimpan koordinat posisi dan ROI polygon (normalized 0-1) untuk overlay pada peta. |
| **parking_history** | Audit log setiap perubahan status slot. Digunakan untuk laporan okupansi dan analisis tren. |
| **device_status** | Melacak status online/offline perangkat Jetson berdasarkan `last_seen` heartbeat. Menyimpan counter kendaraan masuk/keluar harian. |
| **parking_admins** | Tabel autentikasi admin. Password di-hash dengan bcrypt. Default: `admin@parking.com`. |

---

## Fitur Utama

- **Real-time Detection**, Deteksi kendaraan per slot menggunakan YOLOv8 + TensorRT pada Jetson Nano
- **Live MJPEG Stream**, Stream video langsung dari kamera dengan ROI overlay
- **WebSocket + Polling**, Update status parkir real-time ke dashboard
- **User Dashboard**, Tampilan publik ketersediaan parkir dengan peta interaktif
- **Admin Dashboard**, Monitoring CCTV, laporan, dan manajemen slot
- **Multi-Zone Support**, Mendukung beberapa area parkir (Case 1, Case 2, dll.)
- **Occupancy Reports**, Histori dan tren okupansi dengan export CSV
- **Auto-Reconnect**, Kamera dan WebSocket otomatis reconnect jika terputus

---

## Struktur Proyek

```
web-deploy/
├── backend/
│   ├── main.py              # Entry-point FastAPI, WebSocket, lifespan
│   ├── config.py            # Konfigurasi environment & CORS
│   ├── database.py          # SQLAlchemy engine & session
│   ├── routers/
│   │   ├── auth.py          # Login & JWT token
│   │   ├── parking.py       # Status parkir & zones
│   │   ├── ingest.py        # Data ingestion dari Jetson
│   │   ├── reports.py       # Laporan & export CSV
│   │   └── slots.py         # CRUD slot parkir
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic schemas
│   └── services/            # WebSocket manager, seed data, derive
├── frontend/
│   ├── app/                 # Next.js App Router pages
│   │   ├── (user)/          # Halaman publik
│   │   └── admin/           # Dashboard admin (protected)
│   ├── components/          # React components
│   ├── lib/                 # API helpers, WebSocket, context
│   └── types/               # TypeScript type definitions
└── docs/                    # Dokumentasi & asset
```

---

## Setup & Instalasi

### Prasyarat

- Python 3.10+
- Node.js 20+
- PostgreSQL / Supabase (production)
- NVIDIA Jetson Nano dengan JetPack R32.7.6 (untuk edge device)

### Backend

```bash
# Clone repository
git clone <repo-url>
cd web-deploy

# Aktifkan virtual environment
python -m venv venv
source venv/bin/activate        # Linux/Mac
# .\venv\Scripts\Activate.ps1   # Windows

# Install dependencies
pip install -r backend/requirements.txt

# Konfigurasi environment
cp backend/.env.example backend/.env
# Edit backend/.env sesuai kebutuhan

# Jalankan server
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Jalankan development server
npm run dev

# Buka http://localhost:3000
```

### Konfigurasi Environment (backend/.env)

```env
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_SECRET=your-secret-key
ACCESS_TOKEN_EXPIRE_MINUTES=1440
API_KEY=jetson_nano_api_key_secret_2026
CORS_ORIGINS=http://localhost:3000
```

---

## API Endpoints

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| `GET` | `/api/zones` | - | Daftar zona parkir + status |
| `GET` | `/api/parking/status` | - | Ringkasan ketersediaan |
| `POST` | `/api/ingest` | API Key | Kirim data deteksi dari Jetson |
| `POST` | `/api/auth/login` | - | Login admin (return JWT) |
| `GET` | `/api/slots` | JWT | Daftar slot |
| `POST` | `/api/slots` | JWT | Tambah slot ke sebuah area (`zone_id` wajib) |
| `PUT` | `/api/slots/{slot_id}` | JWT | Ubah kode atau status slot |
| `DELETE` | `/api/slots/{slot_id}` | JWT | Hapus slot |
| `GET` | `/api/reports` | JWT | Histori perubahan slot |
| `GET` | `/api/reports/trend` | JWT | Tren okupansi |
| `GET` | `/api/reports/export` | JWT | Export CSV |
| `WS` | `/ws/parking` | - | WebSocket real-time update |

---

## Setup Edge Device (Jetson Nano)

Image Docker untuk menjalankan parking detector di Jetson Nano tersedia di Docker Hub:

> **Docker Hub:** [minjeong8/parking-detector](https://hub.docker.com/repository/docker/minjeong8/parking-detector/general)

### Prasyarat Jetson

- NVIDIA Jetson Nano dengan JetPack R32.7.6
- `nvidia-docker2` terinstall
- USB Webcam (UVC compatible)

### Quick Start

```bash
# Pull image
sudo docker pull minjeong8/parking-detector:latest

# Jalankan container
sudo docker run -d --runtime nvidia \
  --device /dev/video0 \
  -p 9090:9090 \
  --restart on-failure \
  --name parking-detector \
  minjeong8/parking-detector:latest \
  python3 -u parking_trt.py \
    --engine best.engine \
    --roi new-json-parking.txt \
    --cam 0 \
    --api-url http://<SERVER_IP>:8000 \
    --interval 2
```

> Ganti `<SERVER_IP>` dengan IP server backend.

### Konfigurasi ROI Polygon

Untuk membuat atau mengedit Region of Interest (ROI) polygon pada area parkir, gunakan tool berikut:

> **Roboflow Polygon Zone:** [polygonzone.roboflow.com](https://polygonzone.roboflow.com/)

Upload gambar/screenshot area parkir, gambar polygon untuk setiap slot, lalu export koordinat sebagai JSON. File JSON ini digunakan sebagai parameter `--roi` pada parking detector.

---

## Eksperimen Model

Model YOLOv8n yang digunakan dalam proyek ini melalui proses eksperimen dan training yang terdokumentasi di Kaggle. Eksperimen mencakup perbandingan berbagai konfigurasi model, evaluasi metrik (mAP, precision, recall), dan optimasi hyperparameter untuk mendapatkan performa terbaik pada kasus deteksi kendaraan di area parkir.

> **Kaggle Notebook:** [Experiment Smart Parking](https://www.kaggle.com/code/wisamw/experiment-smart-parking)

Model terbaik hasil eksperimen kemudian di-convert ke format ONNX dan dioptimasi menggunakan TensorRT (FP16) untuk inferensi real-time di Jetson Nano.

---

## Default Admin

| Email | Password |
|-------|----------|
| `admin@parking.com` | `admin123` |

Admin otomatis dibuat saat pertama kali server dijalankan jika tabel kosong.

---

## Lisensi

Copyright (C) 2026 wisamWR

DinusPark dirilis dengan [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). Siapa pun boleh memakai, mengubah, dan menyebarkannya. Kalau versi yang diubah disebarkan, atau dijalankan sebagai layanan yang dipakai orang lain lewat jaringan, kode sumbernya wajib dibuka dengan lisensi yang sama.

Model YOLOv8n di `testing/models` berasal dari [Ultralytics](https://github.com/ultralytics/ultralytics) dan juga berlisensi AGPL-3.0.
