# Platform Aspirasi & Advokasi Mahasiswa (DPM/BEM) - Neo-Brutalist Web App

Implementasi full-stack platform aspirasi dan pelacakan advokasi mahasiswa dengan tema **Civic Neo-Brutalism** (garis tegas `2px`, hard offset shadow `0px` blur, tanpa gradasi warna, tanpa emoji).

## Struktur Folder
- `frontend/` - Aplikasi React + TypeScript + Vite (port `5173`)
- `backend/` - REST API Golang (`net/http` + `pgx/v5`, port `8090`)
- `design-figcraft/` - Skrip generator desain dan file `.figcraft` untuk FigCraft
- `docker-compose.yml` - Konfigurasi PostgreSQL 16 (port `5432`)

## Cara Menjalankan

### 1. Jalankan PostgreSQL 16
```bash
docker compose up -d
```

### 2. Jalankan Backend Go (Port `8090`)
```bash
cd backend
PORT=8090 \
DATABASE_URL="postgres://dpm_user:dpm_secret_2026@127.0.0.1:5432/aspirasi_dpm?sslmode=disable" \
ADMIN_PASSCODE="dpm2026" \
go run ./cmd/api
```
Migrasi SQL dan data referensi awal (`ASP-2026-0418`, `ASP-2026-0392`, `ASP-2026-0421`) berjalan otomatis saat server start.

### 3. Jalankan Frontend React + TypeScript (Port `5173`)
```bash
cd frontend
npm install
npm run dev
```
Buka `http://127.0.0.1:5173`. Vite mem-proxy seluruh request `/api` ke `http://127.0.0.1:8090`.

## Pengujian
```bash
cd backend && go test -v ./...
cd frontend && npm run build
```
