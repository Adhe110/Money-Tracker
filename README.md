# Moneywise

Aplikasi pencatat keuangan berbasis web yang bisa dipasang sebagai PWA di ponsel dan desktop. Aplikasi tidak membutuhkan akun.

## Menjalankan lokal

PWA membutuhkan HTTPS atau `localhost`. Untuk mencoba di komputer, jalankan server dari folder proyek:

```powershell
python -m http.server 8000
```

Buka `http://localhost:8000` di browser.

## Memasang di ponsel

Aplikasi perlu di-host di alamat HTTPS, misalnya GitHub Pages.

- **Android:** buka alamat HTTPS di Chrome, lalu pilih **Install app** atau **Tambahkan ke layar utama** dari menu browser.
- **iPhone/iPad:** buka alamat HTTPS di Safari, tekan **Share**, lalu pilih **Add to Home Screen**.

Setelah kunjungan pertama, service worker menyimpan bagian aplikasi agar bisa dibuka offline. Transaksi disimpan lokal di browser/perangkat ini dan tidak otomatis tersinkron ke perangkat lain.

## Fitur

- Catat, edit, dan hapus pemasukan maupun pengeluaran.
- Ringkasan saldo dan transaksi bulanan.
- Filter transaksi berdasarkan jenis, bulan, dan kata kunci.
- Ekspor transaksi ke CSV dengan perlindungan dari rumus spreadsheet.
- Tampilan responsif untuk layar desktop dan ponsel.
