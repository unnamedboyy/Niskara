# Niskara

> *"Hadir tak harus terlihat di meja yang sama; yang penting arah dan jejaknya tetap jelas."*

**Niskara** adalah aplikasi web absensi *Work From Home* (WFH) dan monitoring karyawan yang saya bangun. Saya menamainya dari gabungan **Niskala** (hadir tanpa batas fisik) dan **Arah** (tujuan serta jejak yang terukur):

* **Nis** — keberadaan yang ringan: tidak menuntut ruang kantor fisik, namun tetap tercatat dengan jujur.
* **Kara** — arah dan ketepatan: menyatukan waktu kerja, status aktif, dan rekap harian dalam satu alur.

Bagi saya, kehadiran jarak jauh bukan sekadar formalitas, melainkan tetap harus punya ritme, akuntabilitas, dan kejelasan langkah dari rumah.

**Penulis:** Kaisar Simatupang

## Daftar Isi

1. [Pemenuhan Soal](#pemenuhan-soal)
2. [Fitur](#fitur)
3. [Arsitektur](#arsitektur)
4. [Tech Stack](#tech-stack)
5. [Cara Menjalankan (Docker)](#cara-menjalankan-docker)
6. [Alur Uji Coba End-to-End (Siap Testing)](#alur-uji-coba-end-to-end-siap-testing)
7. [Daftar API](#daftar-api)
8. [Struktur Database](#struktur-database)
9. [Struktur Folder](#struktur-folder)
10. [Keputusan Desain](#keputusan-desain)
11. [Keamanan](#keamanan)
12. [Asumsi](#asumsi)
13. [Batasan dan Pengembangan Lanjut](#batasan-dan-pengembangan-lanjut)
14. [Pengembangan Lokal (tanpa Docker)](#pengembangan-lokal-tanpa-docker)
15. [Pemecahan Masalah](#pemecahan-masalah)

## Pemenuhan Soal

| Syarat soal | Pemenuhan |
| ----- | ----- |
| Backend JavaScript/TypeScript | Saya gunakan TypeScript di atas Node.js |
| Framework NestJS | Gateway dan ketiga service saya bangun dengan NestJS |
| Database MySQL | MySQL 8 dengan tiga database terpisah |
| Frontend React.js | React + TypeScript (Vite), Tailwind CSS v4 |
| Struktur database yang tepat | Tiga database, relasi logis lewat `employee_id`, constraint unik |
| Koneksi ke database | TypeORM (`mysql2`) |
| API dengan konsep microservices | Gateway + Auth + Employee + Attendance Service |
| CRUD lewat API | Karyawan: tambah, lihat, ubah, nonaktifkan; absensi: clock in/out, riwayat, rekap |
| Halaman dan pemanggilan API dari frontend | Login, Absen, Riwayat, Data Karyawan, Monitoring Absensi |
| Komponen custom | `CameraCapture`, `ClockDisplay`, `DataTable`, `Modal`, `Pagination`, `ProtectedRoute`, `AuthImage`, `IdleLogout`, `EmployeeForm` |
| **Use case 1** — absen WFH: login, capture tanggal dan waktu, upload foto | Login, clock in/out dengan waktu dari server, foto dari kamera |
| **Use case 2** — master karyawan oleh HRD dan kontrol absensi (view only) | CRUD karyawan oleh HRD, monitoring absensi tanpa fitur ubah/hapus |

## Fitur

### Karyawan

* Login menggunakan email dan password.
* Melakukan **clock in** dan **clock out** dengan foto langsung dari kamera browser (tanpa memilih file dari penyimpanan).
* Mencatat tanggal dan waktu di **server**, bukan dari perangkat pengguna.
* Membatasi satu kali clock in dan satu kali clock out per hari.
* Menghitung **total jam kerja** otomatis dari selisih clock out dan clock in.
* Menampilkan riwayat absensi (tanggal, masuk, pulang, total jam, catatan).
* Menampilkan jam digital berjalan.
* Menyediakan **UI adaptif per periode waktu** (`pagi`, `siang`, `sore`, `malam`) lewat token CSS (`[data-theme]`) dan banner latar `.hero-bg-fade`.

### HRD

* Mengelola data karyawan: tambah (form grid 2 kolom di layar `sm:` ke atas), lihat, cari (nama, NIK, email), edit, nonaktifkan/aktifkan.
* Menampilkan ringkasan status di halaman Data Karyawan (total terdaftar, aktif/nonaktif pada halaman), filter status (Semua / Aktif / Nonaktif), serta pilihan jumlah baris per halaman (10 / 25 / 50, bawaan 25).
* Membuat akun login otomatis saat karyawan ditambahkan, serta menyinkronkan status aktif dan email ke akun login.
* Menyediakan **monitoring absensi (view only):** filter tanggal dan karyawan, ringkasan halaman (data halaman, sudah clock out, total jam kerja), kolom Masuk / Pulang / Total Jam, serta foto masuk dan pulang.
* Menyediakan **ekspor CSV** untuk rekap absensi dan data karyawan sesuai filter aktif yang mencakup seluruh hasil (bukan hanya satu halaman), termasuk baris total jam kerja pada rekap absensi.
* Menggunakan **layout HRD** dengan sidebar tetap (fixed/non-scrolling) dan area konten yang dapat di-scroll mandiri, plus banner latar `.hero-bg-fade` yang diselaraskan dengan halaman karyawan.

### Sistem

* Memisahkan dua role (`HRD` dan `EMPLOYEE`) yang saya validasi di Gateway.
* Menerapkan rate limiting login dan idle logout otomatis (lihat [Keamanan](#keamanan)).
* Menyediakan data dummy karyawan (seed) untuk kebutuhan tampilan tabel dan pengujian UI (bukan pengganti alur pencatatan absensi).

## Arsitektur

```text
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

Alur pemanggilan antar service yang saya rancang:

* **Employee → Auth**: membuat akun, mengubah status aktif, mengubah email.
* **Attendance → Employee**: memastikan karyawan aktif dan mengambil nama/NIK untuk rekap.

### Tanggung jawab

| Bagian | Port | Tugas |
| ----- | ----- | ----- |
| **Gateway** | 3000 (publik) | Satu-satunya pintu masuk. Memverifikasi JWT, mengecek role, membatasi laju request, mengisi header internal, meneruskan request. Tanpa database. |
| **Auth Service** | 3001 (internal) | Login, hash password, penerbitan JWT, tabel `users`, seed akun HRD. |
| **Employee Service** | 3002 (internal) | CRUD data master karyawan, ekspor CSV karyawan. |
| **Attendance Service** | 3003 (internal) | Clock in/out, penyimpanan foto, riwayat, rekap, ekspor CSV absensi. |
| **Frontend** | 5173 (publik) | Antarmuka React, disajikan Nginx di Docker. |
| **MySQL** | 3306 | Satu server, tiga database. |

Di Docker Compose, saya sengaja tidak membuka port 3001 sampai 3003 ke luar agar hanya Gateway dan Frontend yang bisa diakses dari host.

## Tech Stack

| Lapisan | Teknologi |
| ----- | ----- |
| Backend | Node.js, TypeScript, NestJS |
| ORM dan database | TypeORM, MySQL 8 |
| Autentikasi | JWT (`@nestjs/jwt`), bcrypt |
| Validasi | `class-validator`, `class-transformer` |
| Upload | Multer |
| Proxy dan pembatasan laju | `http-proxy-middleware`, `@nestjs/throttler` |
| Frontend | React, TypeScript, Vite, React Router, Axios, Tailwind CSS v4 |
| Infrastruktur | Docker, Docker Compose, Nginx |

## Cara Menjalankan (Docker)

### Prasyarat

* Git, Docker Desktop (atau Docker Engine + Compose v2) yang sedang berjalan, dan Node.js (opsional, hanya untuk generate secret acak di langkah 3).
* Port **3000**, **5173**, dan **3306** kosong.
* Browser dengan kamera yang dibuka lewat `http://localhost:5173` (akses kamera hanya diizinkan di `localhost` atau HTTPS).

### Langkah Persiapan, Build, dan Running

1. **Clone repositori dan masuk ke folder proyek**

   ```bash
   git clone <url-repo-niskara>
   cd niskara
   ```

2. **Salin file konfigurasi lingkungan**

   ```bash
   cp .env.example .env
   ```

   (Di Windows PowerShell: `Copy-Item .env.example .env`)

3. **Generate dan isi nilai rahasia di `.env`.** Saya biasa membuat tiga string acak dengan perintah berikut (jalankan tiga kali):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Isi `JWT_SECRET`, `INTERNAL_API_KEY`, dan `MYSQL_ROOT_PASSWORD`, lalu sesuaikan `SEED_HRD_EMAIL` dan `SEED_HRD_PASSWORD` jika perlu.

4. **Build image dan jalankan seluruh stack**

   ```bash
   docker compose up -d --build
   ```

   Build pertama membutuhkan beberapa menit karena mengunduh base image, menginstal dependensi, dan mengompilasi backend serta frontend.

5. **Verifikasi status container dan kesehatan MySQL**

   ```bash
   docker compose ps
   docker compose logs -f gateway
   ```

   Pastikan semua container berstatus `Up` dan MySQL `healthy`.

6. **Buka aplikasi:** <http://localhost:5173>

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
| ----- | ----- |
| `JWT_SECRET` | Kunci penandatangan token yang dipakai Auth Service dan Gateway. |
| `INTERNAL_API_KEY` | Kunci header `x-internal-key` antar service. |
| `MYSQL_ROOT_PASSWORD` | Password root MySQL. |
| `SEED_HRD_EMAIL`, `SEED_HRD_PASSWORD` | Akun HRD awal yang dibuat otomatis saat Auth Service pertama berjalan. |

Compose akan berhenti dengan pesan jelas jika variabel wajib masih kosong. File `.env` tidak saya masukkan ke Git; yang saya commit adalah `.env.example`.

## Alur Uji Coba End-to-End (Siap Testing)

Akun HRD awal (dibuat otomatis oleh seed):

| Role | Email | Password |
| ----- | ----- | ----- |
| HRD | `hrd@perusahaan.com` | `Hrd12345!` |

> Akun ini hanya untuk demo. **Ganti `SEED_HRD_PASSWORD` di `.env` sebelum dipakai di lingkungan nyata.** Jika saya mengubah nilai di `.env`, saya memakai nilai tersebut untuk login. Karena seed hanya berjalan saat akun belum ada, perubahan password setelah akun terbentuk memerlukan `docker compose down -v`. Password akun dummy/seed lain tidak saya cantumkan statis di dokumen ini—silakan cek skrip seed di `auth-service` atau sesuaikan di lingkungan lokal.

### 1. Smoke Test API lewat Gateway

Sebelum menguji di browser, saya biasanya memastikan Gateway dan Auth Service merespons dengan benar:

```bash
# Login HRD dan simpan token
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"hrd@perusahaan.com","password":"Hrd12345!"}' | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.accessToken ?? '');")

echo "Token: $TOKEN"

# Cek identitas user dari token
curl -s http://localhost:3000/auth/me \
  -H "Authorization: Bearer $TOKEN"

# Cek akses jalur internal diblokir dari luar (harus 404/401/403, bukan 200)
curl -i -s http://localhost:3000/internal/users
```

### 2. Uji Coba Alur HRD (Master Karyawan & Ekspor)

1. Buka <http://localhost:5173> lalu login memakai akun HRD.
2. Masuk ke menu **Data Karyawan** → klik **+ Tambah Karyawan**.
3. Isi NIK, nama lengkap, email, jabatan, departemen, tanggal bergabung, dan password awal (minimal 6 karakter), lalu simpan.
4. Uji pencarian (nama/NIK/email), filter status (`Aktif` / `Nonaktif`), dan edit data/email.
5. Klik **Ekspor CSV** dan pastikan file terunduh sesuai filter aktif.

### 3. Uji Coba Alur Karyawan (Clock In, Clock Out, Riwayat)

1. **Keluar** dari sesi HRD, lalu login memakai email dan password karyawan yang baru dibuat.
2. Masuk ke halaman **Absen**, izinkan akses kamera browser, klik **Ambil Foto**, lalu **Clock In**.
3. Pastikan status hari ini berubah menjadi sudah clock in dan tercatat di **Riwayat** dengan waktu dari server.
4. Ambil foto lagi lalu **Clock Out**, dan pastikan **Total Jam Kerja** terhitung otomatis.

### 4. Uji Coba Monitoring HRD (View Only)

1. Login kembali sebagai HRD → buka **Monitoring Absensi**.
2. Filter berdasarkan tanggal dan karyawan, lalu klik **Lihat** untuk memeriksa foto masuk dan pulang.
3. Pastikan tidak ada tombol edit/hapus absensi (sesuai aturan *view only*), lalu uji **Ekspor CSV** rekap absensi dan cek baris total jam kerjanya.

### 5. Uji Coba Keamanan Dasar

* **Rate limit login:** coba login gagal berulang (> 5 kali/menit dari IP yang sama) dan pastikan muncul respons `429`.
* **Akun nonaktif:** nonaktifkan karyawan dari halaman HRD, lalu pastikan akun tersebut gagal login/absen.
* **Idle logout:** biarkan sesi terbuka tanpa aktivitas hingga batas waktu idle untuk memastikan peringatan dan logout otomatis lintas tab.

## Daftar API

Semua request dari frontend saya arahkan lewat Gateway (`http://localhost:3000`) dengan header `Authorization: Bearer <accessToken>` dan body JSON (kecuali endpoint upload).

### Auth

| Metode | Endpoint | Role | Keterangan |
| ----- | ----- | ----- | ----- |
| POST | `/auth/login` | publik | Body: `{ "email", "password" }`. Mengembalikan `accessToken` dan `user`. Dibatasi 5 percobaan/menit/IP. |
| GET | `/auth/me` | login | Identitas dari token (`userId`, `email`, `role`, `employeeId`). |

### Karyawan (khusus HRD)

| Metode | Endpoint | Keterangan |
| ----- | ----- | ----- |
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
| ----- | ----- | ----- | ----- |
| POST | `/attendances` | EMPLOYEE | Clock in. `multipart/form-data`: `photo` (file, wajib), `note` (opsional). |
| POST | `/attendances/check-out` | EMPLOYEE | Clock out. `multipart/form-data`: `photo` (wajib). |
| GET | `/attendances/today` | EMPLOYEE | Status hari ini (`hasCheckedIn`, `hasCheckedOut`, `attendance`). |
| GET | `/attendances/me` | EMPLOYEE | Riwayat sendiri. Query: `page`, `limit`. |
| GET | `/attendances` | HRD | Rekap. Query: `date` (`YYYY-MM-DD`), `employeeId`, `page`, `limit`. |
| GET | `/attendances/export` | HRD | CSV seluruh hasil filter. Query: `date`, `employeeId`. |
| GET | `/attendances/photo/:filename` | HRD | Foto bukti (masuk atau pulang). |

Saya sengaja tidak menyediakan endpoint ubah atau hapus absensi agar kontrol HRD tetap *view only*.

### Kode status umum

| Kode | Arti |
| ----- | ----- |
| 400 | Validasi gagal (data tidak sesuai, foto tidak ada atau format salah, clock out sebelum clock in) |
| 401 | Token tidak ada atau tidak valid; login salah |
| 403 | Role tidak sesuai, atau karyawan nonaktif |
| 404 | Data atau foto tidak ditemukan |
| 409 | Duplikat (NIK/email sudah ada, sudah clock in/out hari ini) |
| 429 | Terlalu banyak percobaan login |
| 503 | Service tujuan tidak dapat dihubungi |

### Endpoint internal (tidak terbuka ke luar)

Dipanggil antar service dengan header `x-internal-key`; Gateway memblokir penerusan jalur `/internal/*`.

* Auth: `POST /internal/users`, `PATCH /internal/users/employee/:id/active`, `PATCH /internal/users/employee/:id/email`, `DELETE /internal/users/employee/:id`
* Employee: `GET /internal/employees/lookup?ids=1,2`, `GET /internal/employees/:id/exists`

## Struktur Database

Saya menggunakan satu server MySQL dengan tiga database terpisah. **Tidak ada foreign key lintas database**; relasi dijaga secara logis lewat `employee_id`.

### `wfh_auth` → `users`

| Kolom | Tipe | Keterangan |
| ----- | ----- | ----- |
| id | INT, PK | |
| email | VARCHAR(100), unik | Dipakai untuk login |
| password_hash | VARCHAR(255) | Hash bcrypt |
| role | ENUM(`EMPLOYEE`, `HRD`) | |
| employee_id | INT, null | Referensi logis ke `employees.id` (kosong untuk HRD awal) |
| is_active | TINYINT | |
| created_at, updated_at | DATETIME | |

### `wfh_employee` → `employees`

| Kolom | Tipe | Keterangan |
| ----- | ----- | ----- |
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
| ----- | ----- | ----- |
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

Total jam kerja tidak saya simpan sebagai kolom statis, melainkan dihitung saat dibaca dari `check_out_at − check_in_at` agar konsisten.

## Struktur Folder

```text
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

## Keputusan Desain

* **Microservices dengan database terpisah.** Saya memisahkan data tiap service agar tidak ada join lintas service; rekap absensi mengambil nama karyawan lewat satu panggilan `lookup` per halaman.
* **HTTP antar service.** Saya memilih HTTP karena sederhana, mudah diuji, dan lebih praktis untuk alur upload foto dibanding TCP.
* **Verifikasi JWT hanya di Gateway.** Service internal tidak membaca token langsung; Gateway mengisi header internal dan **selalu menghapus header `x-user-employee-id` kiriman klien** agar tidak ada spoofing identitas.
* **Kunci internal (`x-internal-key`).** Saya menambah lapisan verifikasi internal selain menutup port service di Docker.
* **Kompensasi, bukan transaksi terdistribusi.** Saat membuat karyawan, saya menyimpan data karyawan lalu membuat akun di Auth Service (rollback kompensasi jika gagal); saat mengubah email/status, Auth Service saya perbarui lebih dulu sebelum data karyawan.
* **Waktu dari server.** Tanggal dan jam absensi selalu berasal dari server dengan zona waktu `Asia/Jakarta` melalui `TZ` container.
* **Anti absen ganda berlapis.** Kombinasi validasi service, unique constraint di database, dan update bersyarat saat clock out untuk menahan race condition.
* **Soft delete.** Karyawan dinonaktifkan alih-alih dihapus agar histori absensi tetap utuh.
* **Foto sebagai bukti.** Disimpan di volume Docker dengan nama acak, dilindungi dari *path traversal*, dan hanya bisa diakses HRD lewat fetch blob ber-token.
* **Sistem tema terpusat.** Saya memetakan palet dan gambar latar (`--bg-image`) lewat `[data-theme]` di `index.css` dengan `.hero-bg-fade`, sementara `Layout.tsx` menahan sidebar HRD tetap terkunci saat konten di-scroll.

## Keamanan

| Lapisan | Penerapan |
| ----- | ----- |
| Password | Hash bcrypt (10 putaran), tidak pernah disimpan atau dikirim dalam bentuk asli |
| Login | JWT berumur **1 jam**; pesan galat sama untuk email salah dan password salah |
| Hak akses | `JwtAuthGuard` + `RolesGuard` di Gateway; pengalihan role di frontend hanya untuk UX |
| Akun nonaktif | Diblokir saat login maupun absen |
| Rate limiting | 5 percobaan login per menit per IP; 100 request per menit per IP untuk endpoint lain (429) |
| Idle logout | Keluar otomatis setelah **10 menit** tanpa aktivitas, peringatan 1 menit sebelumnya, sinkron lintas tab |
| Validasi input | `ValidationPipe` (`whitelist`) dan DTO |
| Upload | Hanya JPG/PNG, maksimal 5 MB, nama file acak |
| Isolasi jaringan | Hanya Gateway dan Frontend yang dipublikasikan |
| CORS | Dibatasi ke origin frontend |
| Rahasia | Disimpan di `.env` (di luar Git) dan divalidasi wajib ada oleh Compose |
| Ekspor CSV | Proteksi CSV injection (awalan `'` untuk `=`, `+`, `-`, `@`) dan BOM UTF-8 |

## Asumsi

1. **Satu kali clock in dan satu kali clock out per hari** pada tanggal yang sama.
2. **Clock out wajib menyertakan foto**, sama seperti clock in.
3. **Absensi tanpa clock out** saya tampilkan sebagai "Belum clock out" tanpa total jam.
4. **Pembuatan akun hanya oleh HRD** (tanpa self-registration).
5. **HRD bersifat view only** untuk data absensi (tanpa edit atau hapus).
6. **Foto wajib diambil langsung dari kamera**, bukan dipilih dari file lokal.
7. **Akun HRD awal** di-seed dari variabel lingkungan.
8. **Ringkasan total jam di layar** mengikuti baris pada halaman aktif, sedangkan CSV memuat seluruh hasil filter.

## Batasan dan Pengembangan Lanjut

Bagian ini saya catat secara terbuka sebagai catatan evaluasi dan rencana iterasi berikutnya.

### Keamanan

* **Belum ada HTTPS.** Cukup untuk lokal; di produksi perlu reverse proxy dengan TLS.
* **Token belum bisa di-revoke** sebelum kedaluwarsa (maksimal 1 jam). Karyawan nonaktif tetap gagal absen karena ada pengecekan ulang, tetapi tokennya masih berlaku di endpoint lain yang tidak mengecek status aktif.
* **Idle logout masih di sisi klien**; otorisasi akhir tetap mengikuti masa berlaku JWT.
* **Penyimpanan token di `localStorage`.** Rentan terhadap XSS dibanding cookie `httpOnly`.
* **Liveness foto belum 100% terverifikasi di server** maupun dilengkapi geolokasi/GPS.
* **Rate limit berbasis IP.** Di balik NAT/Docker bisa berbagi kuota sehingga produksi perlu `trust proxy`.
* **Belum ada fitur ganti/lupa password**, forced password change, atau manajemen multi-HRD.
* **`synchronize: true` dan `allowPublicKeyRetrieval`** hanya saya pakai untuk pengembangan; produksi perlu migrasi dan TLS DB.
* Kredensial demo saya cantumkan di README demi memudahkan pengujian.

### Fungsional & UI/UX (WIP)

* **Sinkronisasi query `?tema=`** pada hook tema masih perlu dirapikan agar tidak tertimpa tema waktu bawaan (`malam` saat dini hari).
* **Seed absensi/foto dummy** belum tersedia di `attendance-service`, sehingga halaman Monitoring kosong sampai ada transaksi absen.
* Belum mendukung koreksi absensi, clock out lintas hari, shift, jam kerja standar, keterlambatan, lembur, cuti, atau izin.
* Rekap jam di UI masih per halaman; belum ada laporan bulanan.
* Belum ada fitur hapus permanen karyawan.
* Dropdown filter karyawan di Monitoring saya batasi maksimal 100 data.

### Konsistensi dan ketahanan

* **Bukan transaksi terdistribusi.** Jika proses gagal di antara penulisan Employee dan Auth, potensi inkonsistensi perlu ditangani dengan Saga/outbox/message queue di produksi.
* Attendance Service bergantung pada ketersediaan Employee Service (mengembalikan 503 jika down).
* Panggilan antar service masih sinkron tanpa retry atau circuit breaker.
* Penyimpanan foto masih memakai volume lokal tanpa object storage, kompresi, atau lifecycle cleanup.

### Kualitas

* Pengujian masih manual; belum ada unit test maupun e2e test.
* Belum ada centralized logging, health check terstandar, monitoring, atau Swagger/OpenAPI.
* Akses kamera terbatas di `localhost` atau HTTPS.
* File CSV mengandung data pribadi sehingga perlu pengelolaan akses yang ketat oleh HRD.

## Pengembangan Lokal (tanpa Docker)

Skema ini saya pakai saat iterasi kode dengan hot reload. Dibutuhkan Node.js 22+ dan instance MySQL.

1. **Jalankan MySQL saja:**

   ```bash
   docker compose up -d mysql
   ```

   Port 3306 terbuka dan `init.sql` membuat tiga database.

2. **Hentikan container aplikasi** agar tidak bentrok port:

   ```bash
   docker compose stop gateway frontend auth-service employee-service attendance-service
   ```

3. **Instal dependensi di tiap folder** (jalankan sekali):

   ```bash
   for dir in gateway services/auth-service services/employee-service services/attendance-service frontend; do
     (cd "$dir" && npm install)
   done
   ```

4. **Siapkan `.env` di tiap folder** dengan `JWT_SECRET` dan `INTERNAL_API_KEY` yang **sama**, lalu jalankan di terminal terpisah:

   | Folder | Port | Variabel penting |
   | ----- | ----- | ----- |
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

## Pemecahan Masalah

| Gejala | Penyebab dan cara saya mengatasinya |
| ----- | ----- |
| `failed to connect to the docker API` | Docker Desktop belum berjalan; buka dan tunggu hingga siap. |
| Compose berhenti dengan pesan "isi ... di .env" | Ada variabel wajib yang masih kosong di `.env`. |
| `Access denied for user 'root'` | `MYSQL_ROOT_PASSWORD` berubah setelah volume dibuat; jalankan `docker compose down -v`. |
| Log awal service `ECONNREFUSED` ke MySQL | Normal sesaat saat MySQL belum siap; service akan retry otomatis. |
| Kamera tidak muncul | Buka lewat `http://localhost:5173` (bukan IP), izinkan akses kamera, dan tutup aplikasi lain yang memakai kamera. |
| Halaman login terus kembali setelah masuk | Token kedaluwarsa atau `JWT_SECRET` tidak sama; bersihkan Local Storage lalu login ulang. |
| 429 saat login | Batas 5 percobaan/menit terlampaui; tunggu satu menit. |
| Frontend "Tidak dapat terhubung ke server" | Gateway belum siap atau `VITE_API_URL` salah saat build (ubah lalu `docker compose build frontend --no-cache`). |
| Port sudah dipakai | Hentikan proses lain yang memakai port 3000, 5173, atau 3306. |

*Niskara — kehadiran yang ringan, jejak yang jelas.*