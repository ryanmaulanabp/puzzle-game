# 🌌 PortalSains - Space-Deck Mainframe v1.0

**PortalSains** adalah platform web interaktif modern yang menyajikan koleksi 19 modul game puzzle kognitif, logika, analisis spasial, dan linguistik. Didesain dengan estetika *Space-Deck Telemetry* futuristik, platform ini dirancang untuk mengasah otak, melatih logika, dan melacak perkembangan kognitif pemain melalui sistem gamifikasi skor XP dan Level.

---

## 🚀 Fitur Utama

- **19 Modul Puzzle Interaktif:** Terdiri dari berbagai kategori tantangan berpikir.
- **Sistem Kognitif & Gamifikasi:** Dapatkan **XP** dari setiap modul yang diselesaikan untuk menaikkan **Level Kognitif** Anda (Deck Officer Cadet, dll.).
- **Desain Space-Deck Premium:** Menggunakan efek *glassmorphism*, neon *holo-glow*, serta animasi mikro yang responsif dan memukau menggunakan **Framer Motion**.
- **Efek Suara Imersif:** Setiap aksi dan penyelesaian modul dilengkapi dengan umpan balik suara interaktif.
- **Penyimpanan State Persisten:** Kemajuan game dan skor tersimpan secara lokal di peramban menggunakan **Zustand** dan `localStorage`.

---

## 🎮 Kategori & Daftar Modul Game

PortalSains mengelompokkan modul puzzle ke dalam 4 bidang kemampuan utama:

### 🗣️ 1. Linguistic (Kebahasaan)
Mengasah kosakata, kecepatan berpikir verbal, dan asosiasi kata.
*   **KataKunci:** Hubungkan petunjuk untuk menebak kata rahasia.
*   **Sirkuit Kata:** Hubungkan huruf-huruf menjadi rangkaian kata valid.
*   **Sarang Lebah:** Puzzle kata dalam struktur heksagonal yang menantang.
*   **TTS Mini:** Teka Teki Silang berukuran ringkas untuk pengisian cepat.
*   **Tangga Kata:** Ubah satu kata menjadi kata lain dengan mengganti satu huruf pada setiap langkah.
*   **Anagram Cepat:** Susun kembali huruf acak menjadi kata bermakna sebelum waktu habis.

### 🧠 2. Logic (Logika & Matematika)
Melatih kemampuan deduksi, pemecahan masalah numerik, dan penalaran logis.
*   **Kalkulasio:** Game matematika cepat untuk melatih kecepatan berhitung.
*   **Sudoku Harian:** Puzzle logika penempatan angka 1-9 klasik.
*   **Kakuro:** Persilangan antara teka-teki silang dan penjumlahan matematika.
*   **Nonogram:** Ungkap gambar piksel misterius berdasarkan petunjuk angka koordinat.
*   **Gabung 2048:** Geser dan gabungkan ubin angka hingga mencapai angka 2048.
*   **Sapu Ranjau:** Bersihkan papan dari ranjau tersembunyi menggunakan petunjuk angka.

### 📐 3. Spatial (Analisis Spasial & Memori Visual)
Melatih visualisasi objek, orientasi ruang, dan pengenalan pola.
*   **Ubin Geser:** Susun kembali ubin acak hingga membentuk gambar/urutan yang benar.
*   **Pola Suara:** Dengarkan, ingat, dan ulangi urutan pola suara dan cahaya yang menyala.
*   **Pipa Air:** Putar segmen pipa untuk menyambungkan aliran air dari sumber ke tujuan.
*   **Pasangan Identik:** Uji memori jangka pendek dengan mencocokkan pasangan kartu yang sama.

### 🗺️ 4. Trivia (Pengetahuan Umum & Tebakan)
Menguji pengetahuan umum dan intuisi visual.
*   **Tebak Harga:** Estimasi harga produk secara akurat dalam batas toleransi.
*   **Peta Buta:** Tebak nama wilayah atau negara berdasarkan siluet peta yang ditampilkan.
*   **Siluet Misteri:** Identifikasi tokoh, hewan, atau objek hanya berdasarkan siluet hitamnya.

---

## 🛠️ Tech Stack & Teknologi

Platform ini dibangun menggunakan teknologi web modern berkinerja tinggi:

*   **Framework:** [Next.js 16.2.6 (App Router)](https://nextjs.org/)
*   **Library UI:** [React 19](https://react.dev/) & [Lucide React](https://lucide.dev/) (Ikonografi)
*   **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) & [PostCSS](https://postcss.org/)
*   **State Management:** [Zustand](https://zustand-demo.pmnd.rs/) (dengan Middleware Persist)
*   **Animasi:** [Framer Motion](https://www.framer.com/motion/)

---

## 🔧 Instalasi & Menjalankan secara Lokal

Ikuti langkah-langkah di bawah ini untuk menjalankan PortalSains di mesin lokal Anda:

1.  **Clone Repository:**
    ```bash
    git clone https://github.com/rahmatulalim/Tugas-Besar-IF4806-Kelompok_01.git
    cd Tugas-Besar-IF4806-Kelompok_01
    ```

2.  **Instalasi Dependensi:**
    Pastikan Anda telah menginstal Node.js versi 18+. Jalankan perintah:
    ```bash
    npm install
    ```

3.  **Jalankan Development Server:**
    ```bash
    npm run dev
    ```

4.  **Buka Aplikasi:**
    Buka peramban Anda dan akses [http://localhost:3000](http://localhost:3000) untuk mulai bermain.

---

## 📂 Struktur Direktori Proyek

```text
├── app/                  # Rute Next.js App Router (masing-masing modul game)
│   ├── anagram-cepat/
│   ├── gabung-2048/
│   ├── kakuro/
│   ...
│   ├── layout.tsx        # Layout utama aplikasi
│   └── page.tsx          # Beranda utama (Space-Deck Mainframe)
├── components/           # Komponen UI reusable (card, dialog, dll.)
├── data/                 # Dataset statis untuk pertanyaan game (TTS, Peta, Trivia)
├── lib/                  # Fungsi utilitas, konstanta, dan sistem suara (sound engine)
├── public/               # Asset statis (efek suara, gambar, dll.)
├── store/                # Zustand State Store (skor global & progres)
└── package.json          # Dependensi proyek & konfigurasi skrip
```

---

## 👥 Tim Pengembang (Kelompok 01)
Proyek ini dikembangkan sebagai bagian dari Tugas Besar **IF4806** oleh Kelompok 01.

