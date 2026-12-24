# Moneywise

Aplikasi pencatat keuangan pribadi berbasis web. Tidak perlu akun atau proses instalasi.

## Menjalankan sebagai PWA

Aplikasi PWA memerlukan HTTPS atau `localhost`; GitHub Pages menyediakan HTTPS. Untuk tes lokal, jalankan server dari folder proyek:

```powershell
python -m http.server 8000
```

Kemudian buka `http://localhost:8000`. Setelah situs dipublikasikan, pasang dari Chrome Android melalui menu **Install app** atau dari Safari iPhone melalui **Share → Add to Home Screen**.

Service worker menyimpan kerangka aplikasi agar bisa dibuka offline setelah kunjungan pertama. Transaksi tetap disimpan secara lokal di browser pada perangkat ini.

## Fitur

- Catat, edit, dan hapus pemasukan maupun pengeluaran.
- Ringkasan saldo dan transaksi bulanan.
- Filter transaksi berdasarkan jenis, bulan, dan kata kunci.
- Ekspor transaksi ke file CSV.
- Tampilan responsif untuk layar desktop dan ponsel.
- Bisa dipasang sebagai aplikasi web progresif (PWA).

Data lokal tidak otomatis tersinkron ke perangkat lain. Ekspor CSV secara berkala jika ingin menyimpan salinan transaksi.
