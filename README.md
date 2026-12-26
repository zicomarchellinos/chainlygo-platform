# ChainlyGo

Satu project Tiket + Rental ekosistem Chainly (demo fiktif).

Live: https://zmsg.my.id/chainlygo/

Kategori: pesawat domestik dan internasional, hotel, kereta api, bioskop, kapal, konser, dan rental (mobil, motor, PS5, PS4, iPhone).

Fitur: pencarian per kategori, filter dan urutan, detail, pilih kursi/kamar/zona/kabin/unit, bundling makanan-minuman dan paket VIP pasangan, antrian virtual checkout (waiting list dengan slot 5 menit agar web stabil saat ramai), checkout saldo ChainlyBank, kartu manual/tersimpan lewat Chainly Secure, Chainly PayLater, promo dan poin, e-tiket QR demo, pesanan saya, batal dan refund, notifikasi, profil ChainlySSO.

Jalankan lokal:

```bash
npm start
npm test
```

API demo: `GET /api/health`, `GET /api/categories`, `POST /api/quote`, `POST /api/queue/join`, `POST /api/queue/leave`, `GET /api/queue/status`, `POST /api/bookings`, `GET /api/bookings`.

Semua jadwal, harga, kursi, unit, dan pembayaran adalah simulasi demo di browser. Bukan tiket asli.
