# BEAST STORE

Web toko publik + panel owner terpisah, satu codebase Next.js yang dideploy sebagai dua project Vercel.

## Arsitektur

- Project pembeli: `APP_MODE=buyer`. Root `/` menampilkan toko; `/owner` dan `/api/owner/*` menghasilkan 404.
- Project owner: `APP_MODE=owner`. Root `/` redirect ke `/owner`; halaman toko tidak tersedia.
- Data bersama di Supabase: `beast_profile`, `beast_products`, `beast_product_variants`, `beast_owner_auth`, bucket publik `beast-images`.
- Owner masuk pertama kali dengan kode setup sekali pakai, lalu membuat PIN 4 angka. Tidak ada login email.
- Produk dapat memiliki varian/pilihan dan pembeli menentukan jumlah; order WhatsApp menyebut produk, varian, jumlah, harga satuan, dan total. Pembayaran DANA manual; tidak ada pembayaran otomatis.

## 1. Supabase

Di project Supabase yang sama dengan MIYOO STORE, jalankan seluruh isi:

`supabase/beast-store.sql`

SQL hanya membuat tabel berprefix `beast_` dan bucket `beast-images`; tabel MIYOO STORE tidak diubah. RLS aktif tanpa policy publik, akses data melalui service role di server.

## 2. GitHub

Buat repo baru, misalnya `beast-store`, lalu push folder ini ke branch `main`.

## 3. Vercel — dua project dari repo yang sama

Buat dua project Vercel dari repo `beast-store`:

1. `beast-store` untuk pembeli.
2. `beast-store-owner` untuk owner.

Environment variables di kedua project:

```text
NEXT_PUBLIC_SUPABASE_URL=<URL project Supabase>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
BEAST_SESSION_SECRET=<string acak panjang>
```

Tambahan yang berbeda:

```text
# project pembeli
APP_MODE=buyer

# project owner
APP_MODE=owner
```

Jangan menaruh service role key atau session secret di chat/repo. Isi langsung di Vercel Environment Variables.

## 4. Verifikasi

Pembeli:

- Halaman toko terbuka, nama BEAST STORE + centang biru tampil.
- Bio simbol tampil per baris.
- Status Buka/Tutup mengikuti 08.00–23.00 WIB.
- Katalog 7 produk tampil; CapCut Pro, Meitu VIP, Wink VIP bertuliskan “Tanya admin”.
- Tombol Order membuka `wa.me/6281533278757` dengan nama produk dan harga.
- Tidak ada tombol/petunjuk owner.

Owner:

- Root link owner redirect ke panel.
- Pertama kali meminta kode setup, lalu pembuatan PIN 4 angka.
- Tab Profil, Produk, Pengaturan bisa dipakai; varian tiap produk bisa ditambah, diubah, dan dihapus.
- Upload foto profil/banner/produk dari HP bekerja.
- Perubahan tampil di link pembeli.

Jangan membagikan link owner, kode setup, atau PIN secara publik.
