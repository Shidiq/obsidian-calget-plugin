# Checklist uji manual

Pakai vault uji, bukan vault utama. Buat dulu sebuah event contoh di Calendar.app untuk besok pukul 09:00–10:00, dengan lokasi, supaya hasilnya mudah dikenali.

## Mac

### Izin

- [ ] Settings → CalGet menampilkan "Diizinkan" dan daftar kalender dengan nama akun yang benar.
- [ ] Setelah Obsidian ditutup dan dibuka lagi, agenda tetap terambil tanpa dialog izin.
- [ ] Setelah Mac di-restart, agenda tetap terambil.

### Membuka dan mengisi

- [ ] Klik tanggal yang belum punya note: note dibuat dengan template Anda, lalu agenda terisi.
- [ ] Klik tanggal yang sudah punya note: note terbuka dan isi di luar blok tidak berubah.
- [ ] Klik lima tanggal dengan cepat: tiap note berisi agenda tanggalnya sendiri.
- [ ] Agenda sepekan sama dengan Calendar.app, termasuk event berulang, event sepanjang hari, dan event lintas hari.
- [ ] Bila memakai Templater: template tetap terisi lengkap di note baru.

### Note event

- [ ] Klik event di panel: note dibuat dengan properti `parent` yang menaut ke daily note hari itu.
- [ ] Klik lagi event yang sama, juga setelah note dipindah folder: note yang sama terbuka.

### Refresh

- [ ] Ubah jam event contoh di Calendar.app, buka note tanggal itu, lalu tekan refresh. Jam di note dan panel ikut berubah.
- [ ] Refresh lagi tanpa perubahan: muncul "tidak ada perubahan".
- [ ] Ubah event dari perangkat lain (misalnya iPhone), tunggu sampai tampil di Calendar.app, lalu refresh.
- [ ] Hapus event contoh, lalu refresh: event hilang dari note.
- [ ] Ketik di note sambil menekan refresh: tidak ada ketikan yang hilang.

### Setelan

- [ ] Matikan satu kalender, lalu refresh: event kalender itu hilang. Nyalakan lagi: event kembali.
- [ ] Matikan "Isi agenda saat tanggal diklik": klik hanya membuka note, refresh tetap mengisi.

### Tampilan

- [ ] Dengan theme Anda, mode terang dan gelap: hari ini, tanggal terpilih, tanggal yang punya note, dan tanggal di luar bulan mudah dibedakan.
- [ ] Sidebar dipersempit sampai sekitar 250 px: tidak ada teks yang terpotong.
- [ ] Navigasi keyboard berjalan dan bingkai fokus terlihat.
- [ ] `Cmd` + arahkan kursor ke tanggal yang punya note: pratinjau muncul.
- [ ] Dengan plugin Calendar asli aktif bersamaan: kedua panel berfungsi.

## iPad

- [ ] CalGet aktif tanpa pesan error setelah vault tersinkron.
- [ ] Klik tanggal membuka daily note.
- [ ] Tanggal yang sudah diisi di Mac menampilkan agenda di panel dan di note.
- [ ] Tanggal yang belum diisi menampilkan pesan untuk membukanya di Mac.
- [ ] Tombol refresh tidak ada, dan setelan CalGet menjelaskan bahwa pengambilan agenda hanya tersedia di Mac.
- [ ] Tanggal dan tombol mudah disentuh, dalam posisi tegak dan mendatar.

Setelah selesai, hapus event contoh dari Calendar.app.
