# Niskara

> *"Hadir tak harus terlihat di meja yang sama; yang penting arah dan jejaknya tetap jelas."*

**Niskara** adalah aplikasi web absensi *Work From Home* (WFH) dan monitoring karyawan. Nama ini memadukan **Niskala** (hadir tanpa batas fisik) dan **Arah** (tujuan serta jejak yang terukur):

- **Nis** — keberadaan yang ringan: tidak menuntut ruang kantor fisik, namun tetap tercatat dengan jujur.
- **Kara** — arah dan ketepatan: menyatukan waktu kerja, status aktif, dan rekap harian dalam satu alur.

Kehadiran jarak jauh bukan sekadar formalitas, tetapi tetap punya ritme, akuntabilitas, dan kejelasan langkah dari rumah.

**Penulis:** Kaisar Simatupang

---

## Daftar Isi

1. [Pemenuhan Soal](#pemenuhan-soal)
2. [Fitur](#fitur)
3. [Arsitektur](#arsitektur)
4. [Tech Stack](#tech-stack)
5. [Cara Menjalankan (Docker)](#cara-menjalankan-docker)
6. [Akun Demo dan Alur Cepat](#akun-demo-dan-alur-cepat)
7. [Daftar API](#daftar-api)
8. [Struktur Database](#struktur-database)
9. [Struktur Folder](#struktur-folder)
10. [Keputusan Desain](#keputusan-desain)
11. [Keamanan](#keamanan)
12. [Asumsi](#asumsi)
13. [Batasan dan Pengembangan Lanjut](#batasan-dan-pengembangan-lanjut)
14. [Pengembangan Lokal (tanpa Docker)](#pengembangan-lokal-tanpa-docker)
15. [Pemecahan Masalah](#pemecahan-masalah)

---

## Pemenuhan Soal

| Syarat soal | Pemenuhan |
|---|---|
| Backend JavaScript/TypeScript | TypeScript di atas Node.js |
| Framework NestJS | Gateway dan tiga service, semuanya NestJS |
| Database MySQL | MySQL 8, tiga database terpisah |
| Frontend React.js | React + TypeScript (Vite), Tailwind CSS v4 |
| Struktur database yang tepat | Tiga database, relasi logis lewat `employee_id`, constraint unik |
| Koneksi ke database | TypeORM (`mysql2`) |
| API dengan konsep microservices | Gateway + Auth + Employee + Attendance Service |
| CRUD lewat API | Karyawan: tambah, lihat, ubah, nonaktifkan; absensi: clock in/out, riwayat, rekap |
| Halaman dan pemanggilan API dari frontend | Login, Absen, Riwayat, Data Karyawan, Monitoring Absensi |
| Komponen custom | `CameraCapture`, `ClockDisplay`, `DataTable`, `Modal`, `Pagination`, `ProtectedRoute`, `AuthImage`, `IdleLogout`, `EmployeeForm` |
| **Use case 1** — absen WFH: login, capture tanggal dan waktu, upload foto | Login, clock in/out dengan waktu dari server, foto dari kamera |
| **Use case 2** — master karyawan oleh HRD dan kontrol absensi (view only) | CRUD karyawan oleh HRD, monitoring absensi tanpa fitur ubah/hapus |

---

## Fitur

### Karyawan
- Login dengan email dan password.
- **Clock in** dan **clock out** dengan foto langsung dari kamera browser (tanpa memilih file dari penyimpanan).
- Tanggal dan waktu dicatat oleh **server**, bukan oleh perangkat pengguna.
- Satu kali clock in dan satu kali clock out per hari.
- **Total jam kerja** dihitung otomatis (selisih clock out dan clock in).
- Riwayat absensi (tanggal, masuk, pulang, total jam, catatan).
- Jam digital berjalan.
- **UI adaptif per periode waktu** (`pagi`, `siang`, `sore`, `malam`) melalui token CSS (`[data-theme]`) dan banner latar `.hero-bg-fade`.

### HRD
- Data karyawan: tambah (form grid 2 kolom di layar `sm:` ke atas), lihat, cari (nama, NIK, email), edit, nonaktifkan/aktifkan.
- Ringkasan status di halaman Data Karyawan (total terdaftar, aktif/nonaktif pada halaman) serta filter status (Semua / Aktif / Nonaktif) dan pilihan jumlah baris per halaman (10 / 25 / 50, bawaan 25).
- Membuat karyawan otomatis membuat akun login; status aktif dan email tersinkron ke akun login.
- **Monitoring absensi (view only):** filter tanggal dan karyawan, ringkasan halaman (data halaman, sudah clock out, total jam kerja), kolom Masuk / Pulang / Total Jam, foto masuk dan pulang.
- **Ekspor CSV** untuk rekap absensi dan data karyawan, mengikuti filter yang aktif, mencakup seluruh hasil (bukan hanya satu halaman). Rekap absensi memuat baris total jam kerja.
- **Layout HRD:** sidebar tetap (fixed/non-scrolling) dengan area konten yang dapat di-scroll secara mandiri, serta banner latar `.hero-bg-fade` yang diselaraskan dengan halaman karyawan.

### Sistem
- Dua role: `HRD` dan `EMPLOYEE`, dicek di Gateway.
- Rate limiting login dan idle logout otomatis (lihat [Keamanan](#keamanan)).
- Data dummy karyawan (seed) untuk keperluan tampilan tabel/pengujian UI (bukan pengganti alur pencatatan absensi).

---

## Arsitektur

```
                     Browser (React, :5173)
                              │
                              ▼
                  ┌──────────────────────┐
                  │   API Gateway :3000  │  verifikasi JWT, cek role,
                  │       (NestJS)       │  rate limiting, CORS, proxy
                  └──────────┬───────────┘
          header internal: x-internal-key, x-user-employee-id
        ┌────────────────────┼─────────────────────┐
        ▼                    ▼                     ▼
 ┌─────────────┐     ┌───────────────┐     ┌─────────────────┐
 │ Auth Service│◄────│Employee Service│◄────│Attendance Service│
 │    :3001    │     │     :3002     │     │      :3003      │
 └──────┬──────┘     └───────┬───────┘     └────────┬────────┘
        ▼                    ▼                      ▼
    wfh_auth            wfh_employee          wfh_attendance
    (users)             (employees)       (attendances) + volume foto
        └───────────────── satu server MySQL ─────────────┘
```

Panah antar service menunjukkan siapa memanggil siapa:

- **Employee → Auth**: membuat akun, mengubah status aktif, mengubah email.
- **Attendance → Employee**: memastikan karyawan aktif dan mengambil nama/NIK untuk rekap.

### Tanggung jawab

| Bagian | Port | Tugas |
|---|---|---|
| **Gateway** | 3000 (publik) | Satu-satunya pintu masuk. Memverifikasi JWT, mengecek role, membatasi laju request, mengisi header internal, meneruskan request. Tanpa database. |
| **Auth Service** | 3001 (internal) | Login, hash password, penerbitan JWT, tabel `users`, seed akun HRD. |
| **Employee Service** | 3002 (internal) | CRUD data master karyawan, ekspor CSV karyawan. |
| **Attendance Service** | 3003 (internal) | Clock in/out, penyimpanan foto, riwayat, rekap, ekspor CSV absensi. |
| **Frontend** | 5173 (publik) | Antarmuka React, disajikan Nginx di Docker. |
| **MySQL** | 3306 | Satu server, tiga database. |

Di Docker Compose, port 3001 sampai 3003 **tidak dibuka ke luar**. Hanya Gateway dan Frontend yang bisa diakses dari komputer host.

---

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Backend | Node.js, TypeScript, NestJS |
| ORM dan database | TypeORM, MySQL 8 |
| Autentikasi | JWT (`@nestjs/jwt`), bcrypt |
| Validasi | `class-validator`, `class-transformer` |
| Upload | Multer |
| Proxy dan pembatasan laju | `http-proxy-middleware`, `@nestjs/throttler` |
| Frontend | React, TypeScript, Vite, React Router, Axios, Tailwind CSS v4 |
| Infrastruktur | Docker, Docker Compose, Nginx |

---

## Cara Menjalankan (Docker)

### Prasyarat
- Docker Desktop (atau Docker Engine + Compose v2) yang sedang berjalan.
- Port **3000**, **5173**, dan **3306** kosong.
- Browser dengan kamera, dibuka lewat `http://localhost:5173` (kamera hanya diizinkan di `localhost` atau HTTPS).

### Langkah

1. **Salin file konfigurasi**

   ```bash
   cp .env.example .env
   ```

   (Windows PowerShell: `Copy-Item .env.example .env`)

2. **Isi nilai rahasia di `.env`.** Buat tiga string acak (jalankan tiga kali):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Isi `JWT_SECRET`, `INTERNAL_API_KEY`, dan `MYSQL_ROOT_PASSWORD`. Ubah juga `SEED_HRD_PASSWORD` jika perlu.

3. **Bangun dan jalankan**

   ```bash
   docker compose up -d --build
   ```

   Build pertama membutuhkan beberapa menit.

4. **Periksa status**

   ```bash
   docker compose ps
   ```

   Semua container harus `Up`, dan MySQL `healthy`.

5. **Buka aplikasi:** <http://localhost:5173>

### Perintah berguna

```bash
docker compose logs -f gateway                    # log satu service
docker compose stop                                # hentikan (data aman)
docker compose start                               # nyalakan kembali
docker compose up -d --build --no-deps frontend    # bangun ulang frontend saja
docker compose build --no-deps --progress=plain frontend  # debug build frontend
docker compose down                                # hapus container (data tetap di volume)
docker compose down -v                             # hapus container DAN semua data (termasuk foto)
```

### Variabel `.env`

| Variabel | Fungsi |
|---|---|
| `JWT_SECRET` | Kunci penandatangan token. Dipakai Auth Service dan Gateway. |
| `INTERNAL_API_KEY` | Kunci header `x-internal-key` antar service. |
| `MYSQL_ROOT_PASSWORD` | Password root MySQL. |
| `SEED_HRD_EMAIL`, `SEED_HRD_PASSWORD` | Akun HRD awal yang dibuat otomatis saat Auth Service pertama berjalan. |

Compose akan **berhenti dengan pesan jelas** jika variabel wajib kosong. `.env` tidak ikut ke Git; yang di-commit adalah `.env.example`.

---

## Akun Demo dan Alur Cepat

Akun HRD awal (dibuat otomatis oleh seed):

| Role | Email | Password |
|---|---|---|
| HRD | `hrd@perusahaan.com` | `Hrd12345!` |

> Akun ini hanya untuk demo. **Ganti `SEED_HRD_PASSWORD` di `.env` sebelum dipakai di lingkungan nyata.** Jika kamu mengubah nilai di `.env`, gunakan nilai tersebut untuk login. Seed hanya membuat akun jika belum ada, jadi mengubah password setelah akun terbentuk memerlukan `docker compose down -v`. Password akun dummy/seed lain tidak dicantumkan statis di dokumen ini—cek skrip seed di `auth-service` atau sesuaikan di lingkungan lokal.

### Mencoba alur lengkap

1. Login sebagai HRD → **Data Karyawan** → **+ Tambah Karyawan** (isi data lengkap dan password awal, minimal 6 karakter).
2. **Keluar**, lalu login dengan email dan password karyawan yang baru dibuat.
3. Halaman Absen: izinkan kamera → **Ambil Foto** → **Clock In**.
4. Setelah beberapa saat: ambil foto lagi → **Clock Out**. Total jam kerja tampil.
5. Login kembali sebagai HRD → **Monitoring Absensi** → filter, klik **Lihat** untuk foto masuk dan pulang, atau **Ekspor CSV**.

---

## Daftar API

Semua request frontend masuk lewat Gateway (`http://localhost:3000`). Header otorisasi: `Authorization: Bearer <accessToken>`. Body JSON kecuali disebut lain.

### Auth

| Metode | Endpoint | Role | Keterangan |
|---|---|---|---|
| POST | `/auth/login` | publik | Body: `{ "email", "password" }`. Mengembalikan `accessToken` dan `user`. Dibatasi 5 percobaan/menit/IP. |
| GET | `/auth/me` | login | Identitas dari token (`userId`, `email`, `role`, `employeeId`). |

### Karyawan (khusus HRD)

| Metode | Endpoint | Keterangan |
|---|---|---|
| POST | `/employees` | Tambah karyawan dan akun login. |
| GET | `/employees` | Daftar. Query: `search`, `status` (`active`/`inactive`), `page`, `limit`. |
| GET | `/employees/export` | CSV seluruh hasil. Query: `search`, `status`. |
| GET | `/employees/:id` | Detail. |
| PATCH | `/employees/:id` | Ubah sebagian data, termasuk `email` dan `isActive`. |
| DELETE | `/employees/:id` | Menonaktifkan (soft delete). |

Contoh body `POST /employees`:

```json
{
  "nik": "EMP001",
  "fullName": "Budi Santoso",
  "email": "budi@perusahaan.com",
  "phone": "08123456789",
  "position": "Staff IT",
  "department": "Teknologi",
  "joinDate": "2026-12-20",
  "password": "Budi12345"
}
```

### Absensi

| Metode | Endpoint | Role | Keterangan |
|---|---|---|---|
| POST | `/attendances` | EMPLOYEE | Clock in. `multipart/form-data`: `photo` (file, wajib), `note` (opsional). |
| POST | `/attendances/check-out` | EMPLOYEE | Clock out. `multipart/form-data`: `photo` (wajib). |
| GET | `/attendances/today` | EMPLOYEE | Status hari ini (`hasCheckedIn`, `hasCheckedOut`, `attendance`). |
| GET | `/attendances/me` | EMPLOYEE | Riwayat sendiri. Query: `page`, `limit`. |
| GET | `/attendances` | HRD | Rekap. Query: `date` (`YYYY-MM-DD`), `employeeId`, `page`, `limit`. |
| GET | `/attendances/export` | HRD | CSV seluruh hasil filter. Query: `date`, `employeeId`. |
| GET | `/attendances/photo/:filename` | HRD | Foto bukti (masuk atau pulang). |

Tidak ada endpoint ubah atau hapus absensi (sesuai syarat *view only* untuk HRD).

### Kode status umum

| Kode | Arti |
|---|---|
| 400 | Validasi gagal (data tidak sesuai, foto tidak ada atau format salah, clock out sebelum clock in) |
| 401 | Token tidak ada atau tidak valid; login salah |
| 403 | Role tidak sesuai, atau karyawan nonaktif |
| 404 | Data atau foto tidak ditemukan |
| 409 | Duplikat (NIK/email sudah ada, sudah clock in/out hari ini) |
| 429 | Terlalu banyak percobaan login |
| 503 | Service tujuan tidak dapat dihubungi |

### Endpoint internal (tidak terbuka ke luar)

Dipanggil antar service dengan header `x-internal-key`; Gateway tidak meneruskan jalur `/internal/*`.

- Auth: `POST /internal/users`, `PATCH /internal/users/employee/:id/active`, `PATCH /internal/users/employee/:id/email`, `DELETE /internal/users/employee/:id`
- Employee: `GET /internal/employees/lookup?ids=1,2`, `GET /internal/employees/:id/exists`

---

## Struktur Database

Satu server MySQL, tiga database. **Tidak ada foreign key lintas database**; relasi hanya logis lewat `employee_id`.

### `wfh_auth` → `users`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INT, PK | |
| email | VARCHAR(100), unik | Dipakai untuk login |
| password_hash | VARCHAR(255) | Hash bcrypt |
| role | ENUM(`EMPLOYEE`, `HRD`) | |
| employee_id | INT, null | Referensi logis ke `employees.id` (kosong untuk HRD awal) |
| is_active | TINYINT | |
| created_at, updated_at | DATETIME | |

### `wfh_employee` → `employees`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INT, PK | |
| nik | VARCHAR(20), unik | |
| full_name | VARCHAR(100) | |
| email | VARCHAR(100), unik | |
| phone | VARCHAR(20), null | |
| position, department | VARCHAR(100) | |
| join_date | DATE | |
| is_active | TINYINT | Soft delete |
| created_at, updated_at | DATETIME | |

### `wfh_attendance` → `attendances`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INT, PK | |
| employee_id | INT | Referensi logis |
| attendance_date | DATE | Diisi server |
| check_in_at | DATETIME | Diisi server |
| photo_path | VARCHAR(255) | Foto clock in |
| check_out_at | DATETIME, null | Diisi server |
| check_out_photo_path | VARCHAR(255), null | Foto clock out |
| note | VARCHAR(255), null | |
| created_at | DATETIME | |
| **UNIQUE** | (`employee_id`, `attendance_date`) | Mencegah absen ganda di level database |

Total jam kerja **tidak disimpan**; dihitung saat dibaca dari `check_out_at − check_in_at` agar selalu konsisten.

---

## Struktur Folder

```
niskara/
├── gateway/                  API Gateway (NestJS)
├── services/
│   ├── auth-service/         Login, JWT, users
│   ├── employee-service/     Data master karyawan
│   └── attendance-service/   Absensi dan foto
├── frontend/                 React + Vite (Tailwind v4, tema per waktu, halaman HRD & Absen)
├── docker/mysql/init.sql     Membuat tiga database
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Keputusan Desain

- **Microservices dengan database terpisah.** Tiap service memiliki datanya sendiri, sehingga tidak ada join lintas service. Rekap absensi mengambil nama karyawan lewat satu panggilan `lookup` untuk seluruh baris pada halaman, bukan satu panggilan per baris.
- **HTTP antar service.** Dipilih karena sederhana, mudah diuji, dan upload foto lebih mudah daripada lewat transport TCP.
- **Verifikasi JWT hanya di Gateway.** Service di belakangnya tidak mengenal token; Gateway menaruh identitas pada header internal dan **selalu menghapus header `x-user-employee-id` kiriman klien**, sehingga karyawan tidak bisa absen atas nama orang lain.
- **Kunci internal (`x-internal-key`).** Lapisan pertahanan tambahan; di Docker, port service tidak dipublikasikan sama sekali.
- **Kompensasi, bukan transaksi terdistribusi.** Saat membuat karyawan: karyawan disimpan, lalu akun dibuat di Auth Service; jika akun gagal dibuat, karyawan dibatalkan. Untuk perubahan email dan status, Auth Service diperbarui **lebih dulu**, baru data karyawan disimpan.
- **Waktu dari server.** Tanggal dan waktu absen tidak pernah diambil dari perangkat pengguna. Zona waktu `Asia/Jakarta` diatur lewat `TZ` di container.
- **Anti absen ganda berlapis.** Pemeriksaan di service dan constraint unik di database; clock out memakai update bersyarat sehingga aman dari dua request bersamaan.
- **Soft delete.** Karyawan hanya dinonaktifkan, sehingga riwayat absensi tetap utuh.
- **Foto sebagai bukti.** Disimpan di volume Docker dengan nama acak, hanya bisa dibuka HRD dengan token (frontend mengambilnya sebagai blob), dengan perlindungan *path traversal*.
- **Sistem tema terpusat.** Palet warna dan gambar latar (`--bg-image`) dipetakan lewat `[data-theme]` di `index.css` dengan `.hero-bg-fade`, sementara `Layout.tsx` menjaga sidebar HRD tetap terkunci saat konten di-scroll.

---

## Keamanan

| Lapisan | Penerapan |
|---|---|
| Password | Hash bcrypt (10 putaran), tidak pernah disimpan atau dikirim dalam bentuk asli |
| Login | JWT berumur **1 jam**; pesan galat sama untuk email salah dan password salah |
| Hak akses | `JwtAuthGuard` + `RolesGuard` di Gateway; frontend juga mengarahkan sesuai role (kenyamanan, bukan batas keamanan) |
| Akun nonaktif | Tidak bisa login dan tidak bisa absen |
| Rate limiting | 5 percobaan login per menit per IP; 100 request per menit per IP untuk lainnya (respons 429) |
| Idle logout | Keluar otomatis setelah **10 menit** tanpa aktivitas, peringatan 1 menit sebelumnya, berlaku lintas tab |
| Validasi input | `ValidationPipe` (`whitelist`) dan DTO |
| Upload | Hanya JPG/PNG, maksimal 5 MB, nama file acak |
| Isolasi jaringan | Hanya Gateway dan Frontend yang dipublikasikan |
| CORS | Dibatasi ke alamat frontend |
| Rahasia | Di `.env` (tidak ikut Git), dibagikan Compose; Compose gagal jika kosong |
| Ekspor CSV | Proteksi CSV injection (sel diawali `=`, `+`, `-`, `@` diberi awalan `'`) dan BOM UTF-8 |

---

## Asumsi

1. **Satu kali clock in dan satu kali clock out per hari.** Clock out hanya pada tanggal yang sama dengan clock in.
2. **Clock out wajib foto**, sama seperti clock in.
3. **Lupa clock out** ditampilkan sebagai "Belum clock out", tanpa total jam.
4. **Akun hanya dibuat HRD.** Tidak ada pendaftaran mandiri; password awal ditentukan HRD.
5. **HRD bersifat view only** terhadap absensi: tidak ada koreksi atau penghapusan.
6. **Foto wajib dari kamera langsung**, bukan dari penyimpanan perangkat.
7. **Akun HRD awal** dibuat dari variabel lingkungan.
8. **Total jam** pada ringkasan halaman Monitoring dihitung dari baris yang tampil; berkas CSV memuat total seluruh hasil filter.

---

## Batasan dan Pengembangan Lanjut

Dicatat dengan jujur sebagai bahan pengembangan berikutnya.

### Keamanan
- **Tanpa HTTPS.** Cocok untuk lokal; produksi memerlukan reverse proxy dengan TLS.
- **Token tidak bisa dicabut** sebelum kedaluwarsa (maksimal 1 jam). Karyawan nonaktif tetap ditolak absen karena status dicek ulang, tetapi tokennya masih berlaku untuk endpoint lain yang tidak memeriksa status.
- **Idle logout hanya di sisi tampilan**; server mengandalkan masa berlaku token.
- **Token di `localStorage`.** Rentan terhadap XSS; alternatifnya cookie `httpOnly`.
- **Foto tidak bisa dijamin 100% *live* di sisi server.** Antarmuka memblokir pilih file, tetapi pengguna teknis tetap bisa mengirim file langsung ke API. Tidak ada verifikasi lokasi/GPS.
- **Rate limit berbasis IP.** Di belakang jaringan Docker, IP klien bisa terlihat sebagai IP internal, sehingga pengguna dari satu mesin berbagi kuota. Produksi perlu konfigurasi `trust proxy`.
- **Belum ada ganti/lupa password**, paksa ganti password saat login pertama, atau manajemen akun HRD tambahan.
- **`synchronize: true` dan `allowPublicKeyRetrieval`** hanya layak untuk pengembangan; produksi memerlukan migrasi dan TLS ke database.
- Password demo tertulis di README untuk keperluan penilaian.

### Fungsional & UI/UX (WIP)
- **Sinkronisasi query `?tema=`** pada hook tema masih perlu dirapikan agar override URL tidak tertimpa tema waktu bawaan (`malam` saat dini hari).
- **Data dummy absensi / foto bukti** belum otomatis ter-seed di `attendance-service`, sehingga halaman Monitoring Absensi bisa kosong sampai ada catatan absensi masuk.
- Tidak ada koreksi absensi, clock out lintas hari, shift, jam kerja standar, keterlambatan, lembur, cuti, atau izin.
- Ringkasan total jam di layar hanya per halaman; tidak ada laporan bulanan.
- Tidak ada hapus permanen karyawan (hanya nonaktif).
- Dropdown karyawan di Monitoring mengambil maksimal 100 karyawan.

### Konsistensi dan ketahanan
- **Bukan transaksi terdistribusi.** Jika Employee Service mati tepat setelah menyimpan karyawan dan sebelum akun dibuat, data bisa tidak konsisten. Solusi produksi: pola Saga atau message queue.
- Attendance Service bergantung pada Employee Service; jika mati, absen dan rekap gagal (503).
- Panggilan antar service sinkron tanpa retry atau circuit breaker.
- Foto disimpan di disk lokal (volume); tanpa object storage, kompresi, atau pembersihan foto lama.

### Kualitas
- Pengujian dilakukan manual; belum ada unit test atau e2e test.
- Belum ada logging terpusat, health check, monitoring, maupun dokumentasi API otomatis (Swagger).
- Kamera hanya berfungsi di `localhost` atau HTTPS.
- Berkas CSV berisi data pribadi karyawan; perlu ditangani hati-hati oleh HRD.

---

## Pengembangan Lokal (tanpa Docker)

Berguna saat mengubah kode (muat ulang otomatis). Butuh Node.js 22+ dan MySQL yang berjalan (cukup jalankan MySQL dari Compose).

1. **MySQL saja:**

   ```bash
   docker compose up -d mysql
   ```

   Port 3306 dipublikasikan, dan `init.sql` membuat tiga database.

2. **Hentikan container aplikasi** agar port tidak bentrok:

   ```bash
   docker compose stop gateway frontend auth-service employee-service attendance-service
   ```

3. **Buat `.env` di tiap folder** dengan nilai `JWT_SECRET` dan `INTERNAL_API_KEY` yang **sama**, lalu jalankan masing-masing di terminal terpisah (`npm install` sekali sebelumnya):

   | Folder | Port | Variabel penting |
   |---|---|---|
   | `services/auth-service` | 3001 | `DB_NAME=wfh_auth`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `INTERNAL_API_KEY`, `SEED_HRD_EMAIL`, `SEED_HRD_PASSWORD` |
   | `services/employee-service` | 3002 | `DB_NAME=wfh_employee`, `AUTH_SERVICE_URL=http://localhost:3001`, `INTERNAL_API_KEY` |
   | `services/attendance-service` | 3003 | `DB_NAME=wfh_attendance`, `EMPLOYEE_SERVICE_URL=http://localhost:3002`, `INTERNAL_API_KEY`, `UPLOAD_DIR=./uploads` |
   | `gateway` | 3000 | `JWT_SECRET`, `INTERNAL_API_KEY`, `AUTH_SERVICE_URL`, `EMPLOYEE_SERVICE_URL`, `ATTENDANCE_SERVICE_URL`, `FRONTEND_ORIGIN=http://localhost:5173` |
   | `frontend` | 5173 | `VITE_API_URL=http://localhost:3000` |

   Semua service memakai `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=root`, dan `DB_PASSWORD` sesuai `MYSQL_ROOT_PASSWORD`.

   ```bash
   npm run start:dev   # di tiap folder backend
   npm run dev         # di frontend
   ```

   Jika memakai `bcrypt` pada npm versi baru, setujui skrip instalasinya (`npm install-scripts approve bcrypt`) lalu `npm rebuild bcrypt`.

---

## Pemecahan Masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `failed to connect to the docker API` | Docker Desktop belum berjalan. Buka dan tunggu hingga siap. |
| Compose berhenti dengan pesan "isi ... di .env" | Variabel wajib kosong di `.env`. |
| `Access denied for user 'root'` | `MYSQL_ROOT_PASSWORD` berubah setelah volume dibuat. Jalankan `docker compose down -v` (menghapus data). |
| Log awal service `ECONNREFUSED` ke MySQL | Normal sesaat saat MySQL belum siap; service mencoba ulang otomatis. |
| Kamera tidak muncul | Buka lewat `http://localhost:5173` (bukan alamat IP), izinkan akses kamera, dan tutup aplikasi lain yang memakai kamera. |
| Halaman login terus kembali setelah masuk | Token kedaluwarsa atau `JWT_SECRET` berbeda. Bersihkan Local Storage dan login ulang. |
| 429 saat login | Batas 5 percobaan per menit terlampaui; tunggu satu menit. |
| Frontend "Tidak dapat terhubung ke server" | Gateway belum siap, atau `VITE_API_URL` salah saat build frontend (ubah, lalu `docker compose build frontend --no-cache`). |
| Port sudah dipakai | Hentikan proses lain di port 3000, 5173, atau 3306. |

---

*Niskara — kehadiran yang ringan, jejak yang jelas.*