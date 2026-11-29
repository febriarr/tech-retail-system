# Modul media

Pustaka gambar company-wide di Cloudflare R2. Modul lain **tidak menyimpan gambar**; mereka menyimpan `media_id`.

## 1. Aturan data

- Tabel `media` menyimpan **path** (`media/<uuid>.webp`), bukan URL. URL publik dibentuk `MediaUrls` (port)
  (`MEDIA_PUBLIC_BASE_URL` + path), jadi domain bisa diganti tanpa migrasi.
- Hanya **WebP**. Client mengompres sebelum upload (tanpa mengubah ukuran piksel); server tidak memprosesnya.
- Media **tidak pernah ditimpa**: ganti gambar = media baru. Karena itu path boleh di-cache selamanya
  (`Cache-Control: public, max-age=31536000, immutable`).
- Company-wide: tidak ada `outlet_id`. Izin tetap memakai permission outlet aktif (`X-Tenant-Id`).
- Status: `pending` (tiket dibuat) -> `ready` (berkas terverifikasi). Hanya `ready` yang tampil.

## 2. Alur upload

```
Client                         Backend (NestJS)                     R2
  │  kompres ke WebP (canvas)
  ├─ POST /api/media/uploads ──▶ cek ukuran, baris `pending`,
  │   {contentType, sizeBytes}   presigned PUT (10 menit)
  │◀──────── {id, upload:{url, headers}} ──┤
  ├─ PUT url + headers ───────────────────────────────────────────▶ simpan objek
  ├─ POST /api/media/:id/confirm ▶ HEAD (ukuran, Content-Type)  ───▶
  │                               baca 30 byte awal, cek header WebP,
  │                               ukuran RIFF = ukuran berkas, ambil lebar/tinggi
  │◀──────── {id, url, width, height, ...} ┤  baris -> `ready`
```

Presigned PUT **tidak bisa membatasi ukuran berkas** (R2 tidak mendukung presigned POST + policy). Karena itu
`confirm` adalah penjaga sebenarnya: berkas yang tidak sah (bukan WebP, terlalu besar, terpotong, Content-Type
salah) **dihapus dari R2 dan databasenya**, lalu client diminta mengulang dari tiket baru.

Upload yang tidak pernah dikonfirmasi dibuang `CleanupOrphanUploadsUseCase` setelah `MEDIA_PENDING_TTL_MS` (default 24 jam),
dicek tiap `MEDIA_CLEANUP_INTERVAL_MS` (default 1 jam; 0 = mati).

## 3. Endpoint

| Method & path | Permission | Fungsi |
|---|---|---|
| `POST /api/media/uploads` | `media:upload` | minta tiket upload |
| `POST /api/media/:id/confirm` | `media:upload` | verifikasi berkas (hanya pengunggahnya; idempoten) |
| `GET /api/media`, `GET /api/media/:id` | `media:read` | daftar berhalaman / satu media |
| `DELETE /api/media/:id` | `media:delete` | hapus (409 `MEDIA_IN_USE` bila masih dipakai) |

## 4. Memakai dari modul lain

```ts
// catalog/product.schema.ts
import { mediaIdColumn } from '../media/index.js';
export const product = pgTable('product', {
    id: text().primaryKey(),
    coverId: mediaIdColumn('cover_id'),            // FK ke media.id, onDelete: restrict
});

// catalog: application/product (use case): hidrasi URL secara batch (satu query, tanpa N+1)
const images = await this.media.findByIds(rows.map((r) => r.coverId));   // MediaReader
const dto = { ...row, cover: images.get(row.coverId ?? '') ?? null };    // {id, url, width, height}
```

Aturan: jangan impor `media.schema.ts` dari modul lain; pakai `mediaIdColumn()` untuk FK dan `MediaReader` untuk
membaca. Menyimpan `width`/`height` memungkinkan frontend memesan ruang gambar (tanpa layout shift).
Menghapus data yang memakai gambar **tidak** otomatis menghapus media; hapus lewat `DELETE /api/media/:id`.

## 5. Setup Cloudflare R2 (sekali)

1. Buat bucket. **Connect domain kustom** (bukan `r2.dev`: tanpa CDN cache dan dibatasi rate). Isi
   `MEDIA_PUBLIC_BASE_URL` dengan domain itu.
2. Buat API token R2 dengan izin *Object Read & Write* khusus bucket itu. Isi `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
   `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`.
3. **CORS bucket** agar browser boleh `PUT` dari dashboard: origin dashboard, method `PUT`, header
   `content-type` dan `cache-control`.
4. Pastikan domain kustom di-cache Cloudflare (file `.webp` di-cache secara bawaan; header `immutable` dari
   objek dihormati).

> Lapisan R2 (`infrastructure/r2-object-storage.ts`) diuji sampai pembuatan presigned URL (header yang ditandatangani
> diperiksa), tetapi **belum pernah dijalankan terhadap R2 sungguhan**: seluruh test memakai penyimpanan di memori.
> Coba satu upload nyata dari dashboard setelah kredensial terisi.

## 6. Peta file

```
media/
├─ domain/            media.ts (entity) · media.errors.ts · media.repository.ts (port) · media-key.ts · webp-header.ts
├─ application/       use case: request-upload · confirm-upload · list-media · get-media · delete-media · cleanup-orphan-uploads
│                     port: object-storage.ts · media-urls.ts · media-settings.ts; media-reader.ts (API baca untuk modul lain)
├─ infrastructure/    media.schema.ts · drizzle-media.repository.ts · media.persistence-mapper.ts · media-column.ts
│                     r2-object-storage.ts · public-base-url-media-urls.ts · env-media-settings.ts · media-cleanup.scheduler.ts
├─ presentation/      media.controller.ts · media.presenter.ts
└─ media.module.ts · media.permissions.ts · index.ts
```

Di luar modul: `shared/media.ts` (kontrak). Tulis dan baca memakai `DbContext`, jadi ikut `TransactionManager`.
