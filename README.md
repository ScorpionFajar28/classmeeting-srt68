# Portal ID Card B3 & Twibbon + Galeri — SRT 68 Luwu Utara (GitHub + Vercel + Supabase)

Versi lengkap yang dapat di-hosting di **GitHub + Vercel** sekaligus **menyimpan seluruh data secara online & real-time di Supabase** (PostgreSQL + Storage).

## Fitur yang Tersimpan Online di Supabase
- **Galeri Pendukung Twibbon** (foto yang diunggah siswa/guru langsung tampil di semua HP/laptop).
- **Penghitung Unduhan Twibbon** otomatis tersinkronisasi.
- **Kelola Kampanye Twibbon** (tambah/edit/hapus kampanye & unggah bingkai PNG transparan).
- **Studio ID Card B3** (83 data siswa bawaan, edit/tambah/impor Excel, pengaturan warna/font/logo, dan cetak F4/A4).

## Langkah Pemasangan (5 Menit)
1. **Siapkan Supabase:**
   - Buka [supabase.com](https://supabase.com) dan buat project baru (gratis).
   - Buka menu **SQL Editor** → **New query**, salin seluruh isi file `supabase-schema.sql`, lalu klik **Run**.
   - Skrip ini otomatis membuat 4 tabel, mengisi 83 data siswa + kampanye bawaan, membuat bucket storage `srt68-media`, dan mengatur izin akses.
2. **Isi Kunci API Supabase:**
   - Di Supabase Dashboard, buka **Project Settings** → **API** (atau **Data API** & **API Keys**).
   - Buka file `assets/supabase-config.js`, lalu tempel **Project URL** ke `url` dan **anon / public key** ke `anonKey`.
3. **Upload ke GitHub & Deploy ke Vercel:**
   - Ekstrak semua file ZIP ini ke repository GitHub Anda (Public atau Private).
   - Import repository tersebut di [vercel.com](https://vercel.com) → **Add New Project** → klik **Deploy**.
   - Jika koneksi berhasil, pojok kanan atas situs akan menampilkan lencana hijau **`● Online • Supabase`**.
