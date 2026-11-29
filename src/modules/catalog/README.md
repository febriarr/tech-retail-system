# Catalog module

Katalog **company-wide** (satu katalog untuk semua outlet). Outlet hanya menyimpan *pengecualian*: harga khusus dan produk/varian yang disembunyikan.

## Alur
Brand/Kategori/Atribut → Produk (draft, dengan varian) → Publish (active) → per outlet: harga khusus / sembunyikan.

## Struktur
Layer-first, sub-fitur di dalam layer (`domain/<fitur>/`, `application/<fitur>/`, `infrastructure/<fitur>/`, `presentation/<fitur>/`):
- `category` pohon kategori (parent_id self FK, deteksi siklus, `subtreeIds`)
- `brand`, `attribute` (atribut + nilai)
- `product` produk, gambar (relasi ke media), publish check
- `variant` SKU/barcode, harga dasar, berat & dimensi, opsi atribut
- `outlet-catalog` harga khusus + visibilitas per outlet
- `application/catalog-reader.ts` API untuk modul lain; `infrastructure/variant/variant-column.ts` helper FK
- Tulis lewat agregat (`Product`, `Variant`, ...); baca lewat `*Query` port (`product.query.ts`, dst.)

## Aturan penting
- Harga integer rupiah. `weightGrams` wajib (>=0); dimensi cm semua-atau-tidak-sama-sekali; `requiresShipping`.
- Produk baru selalu `draft`; `active` hanya jika lolos publish check (min. 1 varian, harga > 0, berat terisi bila perlu kirim).
- Atribut produk terkunci setelah ada varian. Varian terakhir tidak bisa dihapus. Varian yang sudah dipakai modul lain -> `VARIANT_IN_USE`.
- Slug unik; SKU & barcode unik global.

## Visibilitas (opt-out)
Default: semua produk **tampil** di semua outlet. Yang disimpan hanya pengecualian (`product_outlet_hidden`, `variant_outlet.hidden`).
- Level produk = utama; level varian = pengecualian.
- Massal lewat `POST /catalog/outlet/visibility` dengan scope `products` (pilihan), `filter` (kategori+subkategori/brand/status/q), atau `all`.
- Cara cepat membuat outlet kecil: sembunyikan `all`, lalu tampilkan lewat filter.

## Permission
`category|brand|attribute|product|variant :create|read|update|delete`, `price:update` (harga dasar), `price:override` (harga outlet), `visibility:update`.
Harga dasar diubah lewat PATCH varian + `price:update`.

## Dipakai modul lain
```ts
// schema: FK ke varian
variantId: variantIdColumn()
// sales/cart/storefront
const map = await catalogReader.findSellable(outletId, variantIds)
```
`findSellable` hanya mengembalikan varian aktif & tidak tersembunyi di outlet, lengkap dengan harga akhir, harga dasar, berat, dimensi.
