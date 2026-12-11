# Dokumentasi Pengujian Sistem - Cekin

Pengujian black-box dilakukan pada lingkungan produksi (https://cekin.erlitaal.my.id):

| No | Modul / Role | Skenario Pengujian | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Autentikasi & RBAC | Login Admin, Dosen, Mahasiswa; akses rute role lain | Redirect sesuai role; akses silang ditolak (403) | Valid |
| 2 | Keamanan & CSRF | Request tanpa X-CSRF-Token valid | Ditolak server (403); password di-hash bcrypt | Valid |
| 3 | Admin - Kelola Akun | Persetujuan akun dosen baru, aktivasi, reset password | Status terbarui dan hak akses mengikuti perubahan | Valid |
| 4 | Dosen - MK & Kelas | CRUD mata kuliah & kelas (kode join 6 karakter) | Data tersimpan di MySQL; kode join berfungsi | Valid |
| 5 | Dosen - Jadwal | Tambah jadwal pada hari & ruang yang sudah terpakai | Sistem mendeteksi dan menolak jadwal bentrok | Valid |
| 6 | Mahasiswa - Gabung | Input kode join 6 karakter yang valid | Mahasiswa terdaftar pada kelas_mahasiswa | Valid |
| 7 | Dosen - Sesi | Buat sesi pertemuan & atur mode (auto/buka/tutup) | Sesi tersimpan; pertemuan ganda ditolak | Valid |
| 8 | Aturan Bisnis 1 | Isi presensi 2 kali pada sesi yang sama | Duplikasi presensi ditolak (1 presensi/sesi) | Valid |
| 9 | Aturan Bisnis 2 | Isi presensi saat sesi tutup atau di luar jam jadwal | Pengisian presensi ditolak | Valid |
| 10 | Aturan Bisnis 3 | Isi presensi pada kelas yang tidak diikuti | Ditolak karena tidak terdaftar di kelas | Valid |
| 11 | Rekap & Laporan | Koreksi status, cek persentase, ekspor .xlsx / .csv | Persentase akurat dan file laporan terunduh | Valid |
