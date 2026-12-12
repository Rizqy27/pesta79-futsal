# PESTA 79 – Website Papan Skor Futsal

Website ini memiliki:
- Halaman publik di `/` untuk papan skor live.
- Panel panitia dapat dibuka melalui `/panitia` (login terlebih dahulu).
- Sinkronisasi skor dan timer secara real-time menggunakan Socket.IO.
- Password admin disimpan sebagai environment variable di hosting, bukan di kode publik.

## Deploy ke Render
1. Unggah semua file dan folder proyek ke repository GitHub.
2. Di Render, buat **New Web Service** dan hubungkan repository `Rizqy27/pesta79-futsal`.
3. Build command: `npm install`
4. Start command: `npm start`
5. Tambahkan environment variable:
   - `ADMIN_USER` = `panitiapesta79`
   - `ADMIN_PASSWORD` = buat password baru yang kuat
   - `SESSION_SECRET` = string acak panjang (atau gunakan Generate di Render)
   - `NODE_ENV` = `production`
6. Deploy. Buka URL Render untuk papan skor. Panel panitia ada di halaman yang sama.

## Catatan
Status pertandingan disimpan di memori server. Jika layanan restart, skor dan timer akan kembali ke nilai awal. Gunakan fitur penyimpanan database jika membutuhkan data permanen.
