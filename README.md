# Dashboard Gempa Indonesia (2020–2026)

Dashboard analitik satu halaman berbasis HTML, CSS, JavaScript, dan Chart.js untuk memantau aktivitas gempa bumi bermagnitudo 4,5 ke atas di wilayah Indonesia selama periode 2020–2026.

## Tujuan Dashboard

1. Menampilkan perubahan frekuensi gempa bumi Indonesia dari bulan ke bulan, termasuk lonjakan gempa susulan.
2. Mengidentifikasi wilayah di Indonesia yang paling sering mengalami gempa bumi.
3. Menunjukkan proporsi gempa berdasarkan kategori kedalaman episentrum (dangkal, menengah, dalam).
4. Membandingkan distribusi kelas magnitudo setiap tahun (2020–2026), lengkap dengan filter ambang magnitudo (`M ≥ 4,5`, `M ≥ 5,0`, `M ≥ 6,0`).

## Sumber dan Deskripsi Dataset

- **Sumber:** [USGS Earthquake Catalog (ComCat)](https://earthquake.usgs.gov/fdsnws/event/1/) melalui API publik FDSN Event Web Service (tanpa kunci API).
- **Periode & Kriteria:** 1 Januari 2020 – 14 Desember 2026 (WIB), magnitudo ≥ 4,5, batas geografis 95°–141° BT dan 11° LS–6° LU (diakses 14 Desember 2026).
- **Jumlah Data:** 6.576 kejadian mentah disaring dari wilayah negara tetangga (Filipina, Timor Leste, Malaysia, Palau, Papua Nugini) sehingga tersisa **5.342 gempa** di wilayah Indonesia (1.195 gempa M ≥ 5,0 dan 87 gempa M ≥ 6,0).
- **Pengolahan:** Data mentah GeoJSON (`usgs-indonesia.json`) dibersihkan dan diagregasi secara offline oleh `build_data.py` menjadi `data.js` agar dashboard berjalan statis dan cepat.

## Penjelasan Visualisasi

### 1. Line Chart: Gempa per Bulan 2020–2026
Visualisasi ini digunakan untuk menampilkan tren jumlah gempa selama 84 bulan agar fluktuasi aktivitas seismik dan lonjakan gempa susulan terlihat jelas, dengan puncak tertinggi pada Agustus 2026 sebanyak 271 gempa pasca gempa M 7,8 di Ende.

### 2. Bar Chart: 12 Wilayah Paling Aktif
Visualisasi ini digunakan untuk membandingkan frekuensi episentrum pada 12 wilayah paling aktif di Indonesia, dipimpin oleh Tobelo sebanyak 634 gempa, Ternate 340, Tual 289, dan Laut Banda 250.

### 3. Pie Chart: Kategori Kedalaman
Visualisasi ini digunakan untuk menunjukkan proporsi gempa berdasarkan kedalaman, yaitu dangkal <70 km sebanyak 4.020 gempa atau 75,3%, menengah 70–300 km sebanyak 1.210 gempa atau 22,7%, dan dalam >300 km sebanyak 112 gempa atau 2,1%.

### 4. Stacked Bar Chart: Gempa per Tahun menurut Magnitudo
Visualisasi ini digunakan untuk membandingkan jumlah gempa tiap tahun dari 2020 hingga 2026 berdasarkan kelas M 4,5–4,9, M 5,0–5,9, dan M 6,0+, lengkap dengan detail statistik saat hover.

## Link Deployment

- **Aplikasi Dashboard (Vercel):** https://dashboard-gempa-psi.vercel.app/
- **Repository GitHub:** https://github.com/D-cat1/dashboard-gempa
