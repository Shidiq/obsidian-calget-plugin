# CalGet

Plugin Obsidian pribadi: kalender yang membuka daily note dan menuliskan agenda hari itu dari macOS Calendar.

![Daily note berisi agenda, dengan panel CalGet di sebelah kanan](images/calget.png)

Klik sebuah tanggal, dan daily note tanggal itu terbuka (dibuat bila belum ada) dengan daftar event di dalamnya. Tombol refresh menarik perubahan terbaru.

CalGet berbasis [obsidian-calendar-plugin](https://github.com/liamcain/obsidian-calendar-plugin) dan [obsidian-calendar-ui](https://github.com/liamcain/obsidian-calendar-ui) karya Liam Cain (MIT). Fitur aslinya tetap ada: titik jumlah kata, titik tugas, tag, nomor pekan, weekly note, hover preview, menu klik kanan, dan integrasi Periodic Notes. Id-nya berbeda, jadi keduanya bisa dipasang bersamaan.

| Perangkat | Kalender | Mengambil agenda |
| --- | --- | --- |
| Mac | Ya | Ya |
| iPad dan iPhone | Ya | Tidak, agenda dibaca dari note hasil sinkronisasi |

CalGet hanya membaca Calendar. Event tidak pernah dibuat, diubah, atau dihapus.

<img src="images/calget-panel-gelap.png" alt="Panel CalGet dalam mode gelap" width="320">

Event pada gambar adalah contoh.

## Kebutuhan

- macOS 14 atau lebih baru di Mac dengan chip Apple.
- Obsidian 1.7.2 atau lebih baru di semua perangkat.
- Xcode atau Command Line Tools, untuk mem-build helper.
- Core plugin **Daily notes** aktif, atau plugin Periodic Notes. Format, folder, dan template daily note dibaca dari sana.

## Pemasangan

Ada dua bagian: plugin di Obsidian, dan helper di Mac.

### Memasang plugin lewat BRAT

1. Pasang dan aktifkan [BRAT](https://github.com/TfTHacker/obsidian42-brat) dari **Settings → Community plugins**.
2. Di setelan BRAT, pilih **Add beta plugin**, lalu isi `Shidiq/obsidian-calget-plugin`.
3. Aktifkan **CalGet** di **Settings → Community plugins**. Panelnya muncul di sidebar kanan.

Di iPad dan iPhone, ulangi langkah yang sama. Bila sinkronisasi vault Anda menyertakan folder `.obsidian/plugins`, plugin ikut terpasang sendiri. Helper tidak diperlukan di sana.

### Memasang helper

Helper adalah program kecil yang membaca Calendar. BRAT hanya mengunduh plugin, jadi helper di-build sekali di Mac:

```sh
git clone https://github.com/Shidiq/obsidian-calget-plugin.git
cd obsidian-calget-plugin
./helper/build.sh
```

Hasilnya terpasang di `~/Library/Application Support/obsidian-calget/`, di luar vault supaya tidak ikut tersinkron. Setelah itu, lanjutkan ke [Izin Calendar](#izin-calendar).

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

## Catatan

Tulisan Anda di sini.
```

- Hanya teks di antara kedua penanda yang diganti. **Tulis catatan Anda di luar blok**, karena isi blok ditulis ulang.
- Bila note sudah punya heading `## Agenda`, blok ditaruh di bawahnya. Bila belum, agenda ditaruh di bagian atas, setelah frontmatter dan judul `#`.
- Teks tanpa heading diberi heading `## Catatan` (atau `## Notes`, mengikuti bahasa) supaya tidak menyatu dengan agenda. Heading ini bisa diganti di setelan. Note yang sudah punya heading sendiri tidak ditambahi.
- Bila teks tanpa heading berada di atas agenda dan tidak ada bagian lain setelahnya, agenda dipindahkan ke atas teks itu. Untuk mempertahankan urutan Anda, beri heading pada teks tersebut.
- Penanda yang hilang sebelah, ganda, atau terbalik membuat CalGet berhenti menulis dan memberi tahu Anda.
- Untuk tanggal yang sudah lewat, klik biasa tidak menghapus event yang sudah tercatat bila Calendar kini kosong. Hanya refresh yang menghapusnya.
- Note baru ditunggu sekitar satu detik sebelum diisi, supaya Templater sempat bekerja.

**Note untuk satu event:** klik event di daftar agenda pada panel. CalGet membuka note bernama `2026-12-22 Rapat Prodi`, atau membuatnya bila belum ada, dengan properti yang menaut ke daily note hari itu:

```yaml
parent: "[[2026-12-22]]"
```

- Note baru ditaruh sesuai setelan Obsidian, **Files and links → Default location for new notes**.
- Note boleh dipindah ke folder lain. Bila namanya diubah atau judul event berganti, klik berikutnya membuat note baru.
- Dua event berjudul sama di hari yang sama memakai satu note.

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

Klik tanggal atau event dengan `Cmd` membuka note di split baru. Tahan `Cmd` sambil mengarahkan kursor untuk melihat pratinjau.

## Troubleshooting

| Gejala | Penyebab dan tindakan |
| --- | --- |
| "Izin Calendar ditolak" | Buka System Settings → Privacy & Security → Calendars, lalu beri Obsidian Full Access. |
| "Akses Calendar belum diizinkan" | Tekan **Uji akses** di setelan CalGet. |
| "Helper belum terpasang" | Ikuti [Memasang helper](#memasang-helper). |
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

Butuh Node.js 24 (24.15 atau lebih baru). Setelah `npm ci`:

| Perintah | Kegunaan |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run check` | Type-check TypeScript dan Svelte, peringatan dianggap gagal |
| `npm test` | Unit test (Vitest) |
| `npm run build` | Lint, type-check, lalu bundle `main.js` |
| `npm run install:vault -- "/path/ke/vault"` | Build, lalu salin plugin ke vault tanpa menyentuh `data.json` |
| `npm run build:helper` | Sama dengan `./helper/build.sh` |

- `helper/`: program Swift yang membaca Calendar lewat EventKit.
- `src/agenda/`: mengambil event, menyusun baris, dan menulis blok.
- `src/ui/calendar/`: komponen dari obsidian-calendar-ui 0.3.12 yang sudah diubah.

Sebelum memakai versi baru di vault utama, ikuti [checklist uji manual](docs/uji-manual.md).

**Merilis versi baru:** ubah versi di `manifest.json`, `package.json`, dan `versions.json`, commit, lalu push tag yang sama persis dengan versinya, tanpa awalan `v`. GitHub Actions membuat rilisnya, dan BRAT mengambilnya dari sana.

## Lisensi

MIT. Hak cipta karya asli milik Liam Cain, lihat [LICENSE](LICENSE).
