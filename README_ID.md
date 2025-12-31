# SkyForge

**Manajer Konfigurasi FreeRADIUS** — Aplikasi web modern untuk mengelola konfigurasi server FreeRADIUS dengan antarmuka bergaya hacker.

![Version](https://img.shields.io/badge/version-1.0.0-00ff41?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-00d4ff?style=flat-square)
![Go](https://img.shields.io/badge/Go-1.21+-00ADD8?style=flat-square&logo=go&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)

---

## Ringkasan

SkyForge menyediakan antarmuka web yang powerful untuk mengelola konfigurasi server FreeRADIUS secara remote melalui SSH. Dibangun dengan estetika cyberpunk/hacker, aplikasi ini menawarkan kontrol penuh atas file konfigurasi, manajemen layanan, dan tools diagnostik — semuanya dari browser Anda.

### Fitur Utama

- **Manajemen Konfigurasi Remote** — Edit file radiusd.conf, clients.conf, users, mods-enabled, dan sites-enabled
- **Kontrol Layanan Langsung** — Monitor status, restart service, dan lihat penggunaan resource (CPU, memory, PID)
- **Live Log Viewer** — Stream log FreeRADIUS real-time dengan auto-refresh dan output berwarna
- **Integrasi RadTest** — Test autentikasi RADIUS langsung dari antarmuka web
- **Mode Debug** — Jalankan `radiusd -X` dan tangkap output diagnostik
- **Manajemen Backup** — Auto-backup sebelum edit dengan kemampuan restore satu klik
- **NAS Client Manager** — Tambah dan hapus RADIUS client melalui antarmuka visual
- **Browser Dictionary** — Cari dan jelajahi atribut RADIUS
- **Audit Logging** — Lacak semua perubahan konfigurasi dan aksi

---

## Screenshot

### Dashboard
Dashboard utama menampilkan status layanan real-time dengan penggunaan CPU, memory, dan akses cepat ke semua tools.

![Dashboard](assets/dashboard.png)

### Editor Konfigurasi
Terminal window bergaya macOS untuk mengedit file konfigurasi dengan preservasi sintaks.

![Editor Konfigurasi](assets/radiusd.conf.png)

### Live Logs
Streaming log real-time dengan auto-refresh dan output berwarna.

![Live Logs](assets/live-logs.png)

### RadTest
Test autentikasi RADIUS langsung dari antarmuka web.

![RadTest](assets/radtest.png)

---

## Mulai Cepat

### Prasyarat

- **Go** 1.21 atau lebih tinggi
- **Node.js** 18 atau lebih tinggi
- **Server FreeRADIUS** yang dapat diakses via SSH
- User SSH dengan akses sudo tanpa password untuk perintah `cat` dan `tee`

### Instalasi

1. **Clone repository**
   ```bash
   git clone https://github.com/skydashnet/skyforge.git
   cd skyforge
   ```

2. **Setup Backend**
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env dengan JWT secret Anda
   go build -o skyforge .
   ./skyforge
   ```

3. **Setup Frontend**
   ```bash
   cd frontend
   cp .env.local.example .env.local
   # Edit .env.local dengan URL backend Anda
   npm install
   npm run dev
   ```

4. **Akses aplikasi**
   
   Buka `http://localhost:3000` dan login dengan kredensial default:
   - Username: `admin`
   - Password: `admin123`

5. **Konfigurasi Koneksi Server RADIUS**
   
   Navigasi ke Settings dan masukkan detail SSH server FreeRADIUS Anda.

---

## Konfigurasi

### Variabel Lingkungan Backend

| Variabel | Deskripsi | Default |
|----------|-----------|---------|
| `APP_PORT` | Port server backend | `8889` |
| `JWT_SECRET` | Secret key untuk token JWT | Wajib |

### Variabel Lingkungan Frontend

| Variabel | Deskripsi | Default |
|----------|-----------|---------|
| `NEXT_PUBLIC_API_URL` | URL API Backend | `http://localhost:8889` |

### Persyaratan SSH

User SSH di server RADIUS Anda membutuhkan akses sudo tanpa password untuk operasi file. Tambahkan ke `/etc/sudoers.d/`:

```
your_user ALL=(ALL) NOPASSWD: /usr/bin/cat
your_user ALL=(ALL) NOPASSWD: /usr/bin/tee
```

---

## Tech Stack

| Komponen | Teknologi |
|----------|-----------|
| Backend | Go, Fiber, GORM, SQLite |
| Frontend | Next.js 15, React, Tailwind CSS |
| Komponen UI | shadcn/ui, Lucide Icons |
| Autentikasi | JWT, bcrypt |
| Akses Remote | SSH (golang.org/x/crypto/ssh) |

---

## Fitur Detail

### Manajemen Konfigurasi
Edit semua file konfigurasi FreeRADIUS utama dengan backup otomatis sebelum menyimpan. Mendukung:
- `radiusd.conf` — Konfigurasi server utama
- `clients.conf` — Definisi NAS client
- `users` — File otorisasi user
- `mods-enabled/*` — Konfigurasi modul
- `sites-enabled/*` — Konfigurasi virtual server

### Kontrol Layanan
- Lihat status layanan real-time (aktif/tidak aktif)
- Restart layanan satu klik
- Monitoring penggunaan CPU dan memory
- Pelacakan Process ID

### Tools Diagnostik
- **Live Logs** — Streaming log real-time dengan auto-refresh 3 detik
- **RadTest** — Test autentikasi username/password terhadap NAS manapun
- **Mode Debug** — Tangkap output `radiusd -X` untuk troubleshooting

### Fitur Keamanan
- Autentikasi berbasis JWT
- Audit logging untuk semua aksi
- Backup konfigurasi otomatis
- Autentikasi SSH key/password yang aman

---

## Platform yang Didukung

SkyForge bekerja dengan instalasi FreeRADIUS di:
- Ubuntu/Debian (`/etc/freeradius/3.0`)
- CentOS/RHEL (`/etc/raddb`)
- Arch Linux (`/etc/raddb`)
- FreeBSD (`/usr/local/etc/raddb`)

---

## Kontribusi

Kontribusi sangat diterima! Silakan submit Pull Request.

1. Fork repository
2. Buat branch fitur Anda (`git checkout -b feature/fitur-keren`)
3. Commit perubahan Anda (`git commit -m 'Tambah fitur keren'`)
4. Push ke branch (`git push origin feature/fitur-keren`)
5. Buka Pull Request

---

## Lisensi

Proyek ini dilisensikan di bawah Lisensi MIT — lihat file [LICENSE](LICENSE) untuk detail.

---

## Penulis

**SkydashNET**

---

## Pengakuan

- [FreeRADIUS](https://freeradius.org/) — Server RADIUS paling populer di dunia
- [Fiber](https://gofiber.io/) — Framework web Go terinspirasi Express
- [Next.js](https://nextjs.org/) — Framework React untuk produksi
- [shadcn/ui](https://ui.shadcn.com/) — Komponen yang dirancang dengan indah
- [Lucide](https://lucide.dev/) — Ikon yang indah & konsisten
