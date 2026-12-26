# CalGet

Plugin Obsidian pribadi: kalender yang membuka daily note dan menuliskan agenda hari itu dari macOS Calendar.

Klik sebuah tanggal, dan daily note tanggal itu terbuka (dibuat bila belum ada) dengan daftar event di dalamnya. Tombol refresh menarik perubahan terbaru.

CalGet berbasis [obsidian-calendar-plugin](https://github.com/liamcain/obsidian-calendar-plugin) dan [obsidian-calendar-ui](https://github.com/liamcain/obsidian-calendar-ui) karya Liam Cain (MIT). Fitur aslinya tetap ada: titik jumlah kata, titik tugas, tag, nomor pekan, weekly note, hover preview, menu klik kanan, dan integrasi Periodic Notes. Id-nya berbeda, jadi keduanya bisa dipasang bersamaan.

| Perangkat | Kalender | Mengambil agenda |
| --- | --- | --- |
| Mac | Ya | Ya |
| iPad dan iPhone | Ya | Tidak, agenda dibaca dari note hasil sinkronisasi |

CalGet hanya membaca Calendar. Event tidak pernah dibuat, diubah, atau dihapus.

## Kebutuhan

- macOS 14 atau lebih baru di Mac dengan chip Apple.
- Obsidian 1.7.2 atau lebih baru di semua perangkat.
- Node.js 24 (24.15 atau lebih baru), dan Xcode atau Command Line Tools.
- Core plugin **Daily notes** aktif, atau plugin Periodic Notes. Format, folder, dan template daily note dibaca dari sana.

## Build dan pemasangan

Jalankan di folder ini:

```sh
npm ci
npm run build:helper
npm run install:vault -- "/path/ke/vault"
```

- `build:helper` membuat program kecil pembaca Calendar dan memasangnya di `~/Library/Application Support/obsidian-calget/`. Letaknya di luar vault supaya tidak ikut tersinkron.
- `install:vault` mem-build plugin, lalu menyalin `main.js`, `manifest.json`, dan `styles.css` ke vault. Setelan Anda di `data.json` tidak disentuh.

Kemudian di Obsidian:

1. Buka **Settings → Community plugins**. Bila CalGet belum terlihat, tekan tombol muat ulang di daftar plugin.
2. Aktifkan **CalGet**. Panelnya muncul di sidebar kanan.

Setelah memperbarui plugin, matikan lalu nyalakan lagi CalGet di daftar itu.

**iPad dan iPhone.** Plugin ikut terpasang bila layanan sinkronisasi Anda menyertakan folder `.obsidian/plugins`. Pada Obsidian Sync, aktifkan sinkronisasi community plugins di kedua perangkat. Helper tidak diperlukan di sana.

## Izin Calendar

1. Buka **Settings → CalGet**, lalu tekan **Uji akses**.
2. Pada dialog macOS, pilih **Full Access**. macOS menyebutnya Full Access, tetapi CalGet hanya membaca.
3. Baris **Akses Calendar** berubah menjadi "Diizinkan" dan daftar kalender muncul di bawahnya.

Izin itu tercatat atas nama **Obsidian**, di **System Settings → Privacy & Security → Calendars**. Ada dua akibatnya:

- Build ulang helper tidak menghapus izin.
- Plugin Obsidian lain di Mac ini secara teknis juga bisa membaca Calendar lewat izin yang sama. Pasang hanya plugin yang Anda percaya.

Obsidian bisa ditutup oleh macOS saat izinnya Anda ubah di System Settings. Buka lagi seperti biasa.

## Cara kerja blok agenda

```markdown
## Agenda
%% calget:start %%
- Sepanjang hari: Libur Natal
- 09:00–10:30 **Rapat Prodi** (Ruang S2.01)
- 22:00–24:00 (berlanjut) **Jaga**
%% calget:end %%
```

- Hanya teks di antara kedua penanda yang diganti. **Tulis catatan Anda di luar blok**, karena isi blok ditulis ulang.
- Blok ditaruh di bawah heading `## Agenda` bila ada. Bila tidak ada, heading dan blok ditambahkan di akhir note.
- Penanda yang hilang sebelah, ganda, atau terbalik membuat CalGet berhenti menulis dan memberi tahu Anda.
- Untuk tanggal yang sudah lewat, klik biasa tidak menghapus event yang sudah tercatat bila Calendar kini kosong. Hanya refresh yang menghapusnya.
- Note baru ditunggu sekitar satu detik sebelum diisi, supaya Templater sempat bekerja.

**Refresh** tersedia sebagai tombol di panel dan command `CalGet: Refresh agenda`. Targetnya daily note yang aktif. Bila tidak ada, tanggal yang dipilih di kalender. Refresh meminta akun kalender menyinkronkan diri dan menunggu paling lama tiga detik. Refresh tidak pernah membuat note baru.

**Yang masuk ke vault** hanya jam, judul, serta lokasi dan nama kalender bila diaktifkan. Catatan event dan daftar peserta tidak dibaca. Tautan di judul dan lokasi, misalnya Zoom, dibuang.

## Keyboard

Tekan `Tab` sampai fokus masuk ke grid.

| Tombol | Gerak |
| --- | --- |
| Panah | Sehari atau sepekan |
| `Home`, `End` | Awal atau akhir pekan |
| `Page Up`, `Page Down` | Sebulan |
| `Enter` | Buka daily note |

Klik dengan `Cmd` membuka note di split baru. Tahan `Cmd` sambil mengarahkan kursor untuk melihat pratinjau.

## Troubleshooting

| Gejala | Penyebab dan tindakan |
| --- | --- |
| "Izin Calendar ditolak" | Buka System Settings → Privacy & Security → Calendars, lalu beri Obsidian Full Access. |
| "Akses Calendar belum diizinkan" | Tekan **Uji akses** di setelan CalGet. |
| "Helper belum terpasang" | Jalankan `npm run build:helper` di folder ini. |
| "Calendar tidak merespons" | Buka Calendar.app sampai event tampil, lalu refresh. |
| "Penanda agenda … tidak lengkap atau ganda" | Hapus semua baris `%% calget:… %%` beserta isi bloknya di note itu, lalu refresh. |
| "None of the selected calendars exist" | Kalender yang dipilih sudah tidak ada, misalnya karena akunnya dilepas. Pilih ulang di setelan CalGet. |
| Perubahan belum muncul setelah refresh | Akun belum selesai menyinkron. Pastikan event sudah berubah di Calendar.app, lalu refresh lagi. |
| Undangan yang Anda tolak tetap tampil | Status undangan ada di data peserta, yang sengaja tidak dibaca. |
| Agenda kosong di iPad | Buka tanggal itu di Mac dulu, lalu tunggu vault tersinkron. |
| Nama hari berbahasa Inggris | Pilih `id` di setelan CalGet → **Ganti locale**. |
| Awal pekan ikut berubah di plugin lain | Setelan ini berlaku untuk seluruh Obsidian. Samakan nilainya di CalGet dan plugin Calendar asli. |

Rincian error ada di konsol pengembang Obsidian (`Cmd+Option+I`), dengan awalan `[CalGet]`.

## Mencopot

1. Hapus CalGet di **Settings → Community plugins**.
2. Hapus folder `~/Library/Application Support/obsidian-calget/`.
3. Bila tidak ada plugin lain yang memerlukannya, matikan izin Obsidian di System Settings → Privacy & Security → Calendars.

Blok agenda yang sudah tertulis tetap ada sebagai Markdown biasa.

## Pengembangan

| Perintah | Kegunaan |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run check` | Type-check TypeScript dan Svelte, peringatan dianggap gagal |
| `npm test` | Unit test (Vitest) |
| `npm run build` | Lint, type-check, lalu bundle `main.js` |

- `helper/`: program Swift yang membaca Calendar lewat EventKit.
- `src/agenda/`: mengambil event, menyusun baris, dan menulis blok.
- `src/ui/calendar/`: komponen dari obsidian-calendar-ui 0.3.12 yang sudah diubah.

Sebelum memakai versi baru di vault utama, ikuti [checklist uji manual](docs/uji-manual.md).

## Lisensi

MIT. Hak cipta karya asli milik Liam Cain, lihat [LICENSE](LICENSE).
