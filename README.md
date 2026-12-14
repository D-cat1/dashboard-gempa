# Dashboard Gempa Indonesia

Dashboard satu halaman tentang aktivitas gempa bumi bermagnitudo 4,5 ke atas di wilayah Indonesia selama tujuh tahun terakhir. Dibangun dengan HTML, CSS, dan Chart.js, tanpa proses build, sehingga bisa dijalankan sebagai situs statis di mana saja.

## Tujuan Dashboard

1. Menunjukkan wilayah mana yang paling sering diguncang gempa.
2. Menampilkan perubahan aktivitas gempa dari bulan ke bulan, termasuk lonjakan akibat gempa susulan.
3. Menjelaskan proporsi gempa dangkal, menengah, dan dalam.
4. Membandingkan kelas magnitudo antar tahun supaya skala kejadiannya terbaca, bukan hanya jumlahnya.

## Sumber dan Deskripsi Dataset

- **Sumber:** [USGS Earthquake Catalog (ComCat)](https://earthquake.usgs.gov/fdsnws/event/1/)
- **Akses:** API publik FDSN Event Web Service, tanpa kunci API
- **Tanggal akses:** 14 Desember 2026
- **Kueri:** magnitudo ≥ 4,5; kotak batas 95-141 BT dan 11 LS - 6 LU; 1 Januari 2020 sampai 14 Desember 2026
- **Jumlah mentah:** 6.576 event; setelah penyaringan lokasi menjadi **5.346 gempa**

Penyaringan: kotak batas ikut menangkap episentrum di Filipina selatan, Timor Leste, Malaysia timur, Palau, dan Papua Nugini. Event tersebut dibuang; yang dipertahankan adalah event dengan lokasi berakhiran ", Indonesia" atau nama laut tanpa nama negara.

Data mentah disimpan di `usgs-indonesia.json` (GeoJSON), lalu diagregasi oleh `build_data.py` menjadi `data.js`. Dashboard membaca `data.js`, sehingga tidak memanggil API saat dibuka dan tidak bisa kosong karena API lambat atau diblokir.

## Penjelasan Visualisasi

### 1. Bar Chart, 12 Wilayah Paling Sering Terjadi Gempa
Diagram batang horizontal dengan dua belas nama lokasi USGS yang paling sering muncul sebagai episentrum. Batang horizontal dipilih agar nama tempat tetap terbaca penuh di layar ponsel, dan label sumbu tidak dilewati satu per satu. Tobelo (Halmahera) paling dominan, disusul Laut Banda dan Ternate, yang menunjukkan jalur pertemuan lempeng di timur Indonesia.

### 2. Line Chart, Jumlah Gempa per Bulan 2020-2026
Deret waktu 84 bulan dengan area yang diisi warna. Garis dipakai karena yang ingin ditonjolkan adalah perubahan sepanjang waktu: kondisi normal puluhan gempa per bulan, diselingi lonjakan besar yang umumnya merupakan rangkaian gempa susulan setelah gempa besar.

### 3. Pie Chart (Doughnut), Kategori Kedalaman Episentrum
Proporsi gempa dangkal (<70 km), menengah (70-300 km), dan dalam (>300 km). Jenis ini dipakai karena ketiga kategori membentuk satu keseluruhan 100%. Angka jumlah gempa ditampilkan pada legenda HTML di bawah chart agar kategori kecil tetap terbaca. Hasilnya menegaskan bahwa sebagian besar gempa di Indonesia bersumber dangkal, yaitu 4.024 dari 5.346 event.

### 4. Stacked Bar Chart, Gempa per Tahun menurut Kelas Magnitudo
Batang bertumpuk per tahun yang memisahkan kelas M 4,5-4,9, M 5,0-5,9, dan M 6,0 ke atas. Grafik ini melengkapi grafik bulanan: selain banyaknya kejadian, terlihat pula bahwa gempa besar tetap terjadi hampir setiap tahun.

## Cara Menjalankan

```bash
python3 -m http.server 8123 --bind 0.0.0.0
# buka http://localhost:8123
```

Di mesin dcat, dashboard dijalankan sebagai layanan systemd user supaya selalu aktif:

```bash
systemctl --user enable --now dashboard-gempa.service
```

## Deployment

- **Akses lokal / LAN:** http://192.168.0.125:8123/ (server dcat, port 8123, listen di 0.0.0.0)
- **Repository Gitea:** http://192.168.0.125:3030/dcat/dashboard-gempa-indonesia

## Struktur Proyek

```
.
├── index.html            # struktur halaman
├── style.css             # tema gelap dan tata letak responsif
├── data.js               # hasil agregasi katalog USGS
├── app.js                # konfigurasi empat chart Chart.js
├── build_data.py         # agregasi GeoJSON mentah menjadi data.js
├── usgs-indonesia.json   # data mentah hasil kueri USGS
├── shot-desktop.png      # screenshot 1440x900
├── shot-mobile.png       # screenshot 390x844
└── README.md
```

## Uji Tampilan

Dashboard diuji pada viewport desktop 1440x900 dan ponsel 390x844 (device pixel ratio 2). Pada layar sempit kartu KPI menjadi satu kolom, grid chart menjadi satu kolom, dan tinggi canvas menyesuaikan. Chart batang wilayah diberi tinggi khusus serta `autoSkip: false` agar seluruh dua belas nama lokasi tetap tampil.
