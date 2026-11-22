# Semakan Antara Muka & Pengesahan — 22 November 2026

Aplikasi web interaktif **Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah (معجم اللغة العربية المعاصرة)** telah dibina dan disahkan secara automatik serta visual.

## Skill Claude yang Digunakan

- `cara-kerja-muzzammil`: piawai ketepatan teks primer (tiada rekaan kandungan, rujuk sumber asal Shamela `book_id=29511` & padanan halaman cetak PDF), Bahasa Melayu Malaysia, pelancar dua-klik, dokumentasi lengkap, dan semakan visual tangkapan skrin.
- `arabic-rtl` & `arabic-ui`: struktur RTL/LTR dan isolasi `<bdi>` untuk teks dwibahasa, tipografi Arab `Scheherazade New` & `Aref Ruqaa` setempat tanpa memotong harakat atau merosakkan sambungan huruf, serta navigasi papan kekunci.
- `islamic-ui-ux-design` & `ui-ux-pro-max` + memori reka bentuk pengguna (`feedback-no-ai-slop-design.md`): palet manuskrip klasik **Nila Malam** (lalai), **Merah Delima**, dan **Arang & Emas** bersama kerajang emas champagne dan latar gading (tanpa hijau zamrud sebagai warna utama).

## Pengesahan

- **Data kamus:** 32,300 entri (`10,475` kata kerja, `20,070` mufrad, `1,362` jamak, `24` muthanna, `369` kata tugas), 5,778 akar kata, 28 bab huruf, 34 bidang ilmu (8,051 entri bertanda), dan 40 halaman *Muqaddimah* — padan 100% dengan statistik rasmi pengarang dan halaman cetak PDF (`1–2523`).
- **Semakan sintaks JavaScript:** lulus (`node --check assets/app.js`).
- **Semakan pelayar Chromium (Playwright) melalui `file://`:** lulus dengan **0 ralat konsol/halaman**:
  - Tiada limpahan mendatar (*horizontal overflow*) pada lebar `375px`, `390px`, `768px`, `1024px`, dan `1440px`.
  - Laman utama: 28 bab huruf, indeks jari tepi, carian pintar + tekaan akar (diuji dengan «مستشفى» → `ش ف ي`), dan 8 kad bidang ilmu pilihan.
  - Halaman entri (`#/entri/1.9` — آدَمُ): paparan kata masukan, cip jenis kata, cip bidang ilmu, blok ayat al-Quran, blok ungkapan konteks (`°`), blok sub-entri (`•`), slip makna klik-perkataan (*word-slip peek*), sitasi akademik, dan pratonton/pautan PDF halaman 50.
  - Buruj peta akar (`#/akar/كتب`): peta SVG interaktif boleh diputar, butang pratonton PDF halaman 1901.
  - Ensiklopedia Bidang Ilmu (`#/bidang`): semua 34 disiplin ilmu dipaparkan dengan tepat.
  - Uji Diri (`#/uji`), Mod Gelap, Palet Merah Delima, dan susun atur mudah alih (`390px`) disahkan secara visual.

