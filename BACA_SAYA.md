# Aplikasi Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah (Web App Luar Talian)

**Cara buka:** klik dua kali `index.html` (atau `START-MAC.command` di Mac / `START-WINDOWS.bat` di Windows). Aplikasi ini dibuka terus dalam Chrome, Safari atau Edge dan tidak memerlukan internet atau pelayan.

## Sumber & Statistik Rasmi

Edisi digital interaktif bagi **معجم اللغة العربية المعاصرة** karya **Prof. Dr. Ahmad Mukhtar 'Abd al-Hamid 'Umar (ت ١٤٢٤هـ)** bersama pasukan penyelidik ('Alam al-Kutub, Kaherah, Cetakan Pertama, ١٤٢٩هـ / ٢٠٠٨م).

Teks diekstrak secara langsung daripada pangkalan data al-Maktabah al-Shamilah tempatan (`book_id=29511`) dan dipadankan halaman demi halaman dengan fail imbasan asal `معجم اللغة العربية المعاصرة (1).pdf`:

- **32,300** kata masukan berbaris penuh:
  - **10,475** kata kerja (*أفعال*)
  - **20,070** kata nama tunggal (*مفرد*)
  - **1,362** kata nama jamak (*جمع*)
  - **24** kata nama dua (*مثنى*)
  - **369** kata tugas (*كلمات وظيفية*)
- **5,778** akar kata (*جذور*) merentas **28** bab huruf hijaiyah
- **34** bidang ilmu & istilah moden (Perubatan, Fiqh, Undang-undang, Komputer, Kimia, Fizik, Falsafah, Nahu, Balaghah, Botani, Zoologi, dsb.)

## Ciri Utama

1. **Carian Pintar (Kata Masukan, Akar & Tekaan Morfologi)**
   - Cari dengan atau tanpa baris (*harakat*) dan variasi hamzah.
   - Jika kata terbitan ditaip (cth. «مستشفى» atau «استغفار»), aplikasi meneka akar katanya secara automatik (`ش ف ي`, `غ ف ر`).
   - Tapis mengikut jenis kata: *Semua*, *Kata Kerja (أفعال)*, *Mufrad*, *Jamak*, dan *Kata Tugas*.
2. **Carian Teks Penuh**
   - Mencari di dalam keseluruhan 32,300 takrif, contoh ayat, ungkapan konteks (`°`), dan ayat al-Quran (`﴿...﴾`) berserta serlahan padanan.
3. **Imbasan Cetakan Asal Terbina Dalam (PDF)**
   - Setiap entri dan setiap akar mempunyai butang **Pratonton PDF (hlm. N)** yang membuka halaman imbasan `معجم اللغة العربية المعاصرة (1).pdf#page=N` terus di dalam tetingkap aplikasi, serta pautan **Buka PDF ↗** ke tab baharu.
4. **Buruj Peta Akar Interaktif (5,778 Akar)**
   - Setiap akar dipaparkan sebagai buruj kata terbitan (SVG) yang boleh diseret untuk berputar dengan inersia.
   - Arahkan tetikus pada kata dalam buruj untuk melihat takrif pertamanya secara langsung.
5. **Ensiklopedia 34 Bidang Ilmu**
   - Halaman khas `#/bidang` untuk meneroka 10,064 istilah khusus merentas 34 disiplin ilmu (lengkap dengan kod singkatan Arab dan terjemahan Bahasa Melayu).
6. **Halaman Entri Kaya & Interaktif**
   - Sorotan huruf akar pada kata masukan (boleh ditogol dalam Tetapan).
   - Kotak maklumat saraf & tasrif berwarna biru dakwat (mengikut konvensyen cetakan asal: *الأزرق = المعلومات الصرفية*).
   - Pemisahan jelas bagi makna bernombor (`١ -`, `٢ -`), sub-entri (`•`), ungkapan konteks/kolokasi (`°`), dan petikan ayat al-Quran (`﴿...﴾`).
   - **Klik mana-mana perkataan Arab** dalam takrif untuk membuka slip makna segera (*word-slip peek*) tanpa meninggalkan halaman.
   - **Arahkan tetikus pada lencana akar `[…]`** untuk menggaris bawah semua perkataan seakar di dalam takrif.
   - Salin teks berserta sitasi akademik lengkap (*'Alam al-Kutub, jilid & halaman*).
7. **Uji Diri (Kuiz 10 Soalan)**
   - Dua mod interaktif (*Takrif → Kata* dan *Kata → Takrif*) dengan kiraan mata, bonus rentak (*streak*), dan rekod terbaik.
8. **3 Palet Warna Klasik & Mod Gelap**
   - **Nila Malam** (lalai: biru nila `#1F3A68` + merah rubrik `#962F2F`)
   - **Merah Delima** (`#6B1E2A` + biru dakwat `#1F4170`)
   - **Arang** (`#2B2723` + merah rubrik `#962F2F`)
   - Latar kertas gading, garis halus, tanpa kecerunan; mod gelap menggunakan warna yang sama dalam nada lembut.

## Pintasan Papan Kekunci

| Kekunci | Fungsi |
|---|---|
| `/` | Fokus kotak carian |
| `⌘K` / `Ctrl+K` | Buka palet carian pantas |
| `←` / `→` | Entri seterusnya / sebelumnya (mengikut arah bacaan RTL) |
| `R` | Lompat ke kata rawak |
| `1`–`4`, `Enter` | Jawab kuiz / soalan seterusnya |
| `Esc` | Tutup slip kata, palet carian, pratonton PDF atau tetapan |

## Struktur Fail

- `index.html`, `assets/gaya.css` (satu helaian gaya untuk seluruh aplikasi), `assets/app.js`: kod aplikasi web.
- `fonts/`: fon setempat (`Scheherazade New`, `Aref Ruqaa`, `Newsreader`) untuk operasi 100% luar talian.
- `data/`:
  - `meta.js`, `indeks.js`: metadata, indeks 32,300 entri, 5,778 akar, 34 bidang ilmu, dan 40 halaman *Muqaddimah*.
  - `bab_01.js` … `bab_28.js`: teks penuh setiap bab huruf, dimuat secara dinamik mengikut keperluan.
- `معجم اللغة العربية المعاصرة (1).pdf`: fail imbasan cetakan asal (4 jilid dalam 1 PDF, 3,367 halaman).
- `tools/extract_shamela.py`: skrip pengekstrakan data daripada Shamela (`book_id=29511`).

## Hak Cipta

- **Kandungan kamus & cetakan asal:** © Prof. Dr. Ahmad Mukhtar 'Umar & 'Alam al-Kutub, Kaherah (١٤٢٩هـ / ٢٠٠٨م).
- **Edisi digital interaktif:** © 2026 **Shairazi Mohamad** & **Muzzammil Najib**.

