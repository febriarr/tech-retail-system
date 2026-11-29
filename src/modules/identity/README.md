# Modul identity

Auth (Better Auth), multi-outlet, konteks tenant, dan permission dinamis. Disusun dengan Clean Architecture
(layer-first, sub-fitur di dalam layer): `domain/` -> `application/` -> `infrastructure/` + `presentation/`.
Aturan umum proyek ada di README di root.

## 1. Siapa boleh apa

Satu instalasi = satu perusahaan, banyak outlet (outlet = tenant). **Semua orang adalah user global** (satu akun di
tabel `user`, tidak punya kolom outlet). Yang terikat ke outlet hanya *keanggotaan staf*.

| Posisi | Disimpan di | Akses | Bisa diubah dari frontend? |
|---|---|---|---|
| **owner** | `user.company_role` | semua outlet, semua permission | tidak (bawaan sistem) |
| **super_admin** | `user.company_role` | semua outlet, semua permission | tidak (bawaan sistem); hanya owner yang memberi/mencabut |
| **anggota outlet** (staf) | `member` (tabel Better Auth) | satu outlet, permission sesuai role | ya (role + permission-nya) |
| **pelanggan online** | hanya baris `user` | tidak punya akses dashboard; bebas memilih outlet saat order | – |

Pelanggan = user tanpa `company_role` dan tanpa `member`. Tidak ada kolom penanda: dashboard menolaknya sendiri
(`TenantGuard` → 403 `TENANT_ACCESS_DENIED`, rute perusahaan → 403), dan `/api/me` memberi `outlets: []`. Data pelanggan
(telepon, alamat, riwayat order) **tidak** disimpan di identity: modul `customer` menyimpannya dengan `userId` biasa.

## 2. Alur sebuah request per-outlet

```
Request + cookie sesi + header X-Tenant-Id
  │
  ├─ AuthGuard (global, nestjs-better-auth)       → req.user (401 bila belum login)
  ├─ TenantGuard                                  → ResolveTenantUseCase: baca X-Tenant-Id, outlet ada & boleh
  │     └─ AccessResolver.resolve(user, outlet)      dimasuki, hitung akses (company role / anggota)
  │                                                  → req.tenant = TenantStore
  ├─ PermissionGuard                              → @RequirePermission('x:y') harus ada di permissions (403)
  ├─ TenantInterceptor                            → handler dijalankan di dalam AsyncLocalStorage (TenantRunner)
  ├─ Controller → UseCase → Repository/Query      → outlet dibaca dari CurrentTenant / TenantScope, bukan input
  └─ TransformInterceptor                         → { success: true, data, metadata? }
      (error di mana pun → AppExceptionFilter     → { success: false, error: { code, message, details? } })
```

Rute tingkat perusahaan (tanpa outlet) memakai `@CompanyOnly()` -> `CompanyRoleGuard` (owner/super_admin).
Semua pelanggaran aturan dilempar sebagai `DomainError`; HTTP status ditentukan di `AppExceptionFilter`.

## 3. Alur penting

**Setup awal** `POST /api/setup` (publik, sekali): klaim baris `company` (primary key tetap, aman dari balapan) →
buat akun owner lewat internal adapter Better Auth (tanpa membuka sign-up) → set `company.owner_user_id`.

**Membuat role & permission tanpa ubah kode**: `POST /api/permissions` (opsional, grup `custom`) → `POST /api/roles`
dengan daftar permission → `PUT /api/roles/:id/permissions` untuk mengganti isinya. Berlaku di request berikutnya,
tanpa restart. Permission dari kode (`definePermissions`) disalin ke tabel saat boot oleh `PermissionSyncBootstrap` (memanggil `SyncSystemPermissionsUseCase`).

**Menetapkan staf**
- Staf ke satu outlet: `POST /api/tenant/members` (butuh `member:create` di outlet itu). Akun baru dibuat bila `password` diisi.
- Pelanggan tidak ditetapkan ke outlet: mereka hanya sign-up dari storefront. Cari pengguna lewat `GET /api/company/users?q=...`.
- Anti naik-pangkat: hanya boleh menetapkan role yang permission-nya tercakup permission sendiri; tidak boleh mengubah
  diri sendiri atau anggota yang role-nya lebih tinggi.

**Respons API**: semua sukses dibungkus `TransformInterceptor`. Handler cukup `return dto`. Daftar berhalaman:
`return withMetadata(data, paginationMetadata({...}))`. Lewati pembungkus dengan `@SkipTransform()` (unduh file, webhook).
Rute Better Auth (`/api/auth/*`) di luar Nest sehingga tidak dibungkus.

## 4. Peta folder

```
identity/
├─ identity.module.ts      perakitan: port domain -> adapter Drizzle, use case, controller
├─ identity.permissions.ts permission milik identity (member:*)
├─ index.ts                satu-satunya pintu masuk untuk modul lain
│
├─ domain/                 TANPA framework/ORM. Entity, aturan, error, dan port repository (abstract class)
│   ├─ access/             PermissionSet, OutletGrant, SYSTEM_ROLES
│   ├─ company/ user/ outlet/ member/ role/ permission/ tenant/
│   │                      <x>.ts (entity) · <x>.errors.ts · <x>.repository.ts (port)
├─ application/            use case (`*.use-case.ts`, satu kelas, `execute()`), port query/layanan luar
│   ├─ access/             AccessResolver, AuthenticatedUser
│   ├─ tenant/             ResolveTenantUseCase, GetTenantInfoUseCase, TenantStore, TenantScope (port)
│   ├─ company/ company-user/ me/ outlet/ member/ role/ permission/ user/
│   │                      use case + `*.query.ts` (sisi baca) + `*-view.ts`; `user/user-provisioner.ts` (port akun)
├─ infrastructure/         adapter
│   ├─ auth/               Better Auth (auth.ts, auth.cli.ts, auth.schema.ts = DIBANGKITKAN CLI)
│   ├─ company/ user/ outlet/ member/ role/ permission/
│   │                      `*.schema.ts`, `Drizzle*Repository`, `Drizzle*Query`, `*.persistence-mapper.ts`
│   ├─ user/               BetterAuthUserProvisioner
│   ├─ permission/         DiscoveryPermissionCatalog, PermissionSyncBootstrap
│   └─ tenant/             AsyncLocalStorage: TenantRunner, TenantContext, AlsCurrentTenant, AlsTenantScope, outletIdColumn
└─ presentation/           HTTP: controller, presenter (view -> DTO di `shared/`), guard, interceptor, decorator
    ├─ access/ tenant/ request/ setup/ company/ company-user/ me/ outlet/ member/ role/ permission/
```

Repository menulis lewat `DbContext` (modul `transaction`), jadi otomatis ikut transaksi aktif tanpa parameter `tx`.

## 5. Memakai dari modul lain

```ts
export const SALES_PERMISSIONS = definePermissions('sales', { 'sale:create': 'Membuat penjualan' });

@Module({ providers: [{ provide: MODULE_PERMISSIONS, useValue: SALES_PERMISSIONS }] })
export class SalesModule {}

@Post() @RequirePermission('sale:create')
create() { return this.createSale.execute(); }

// di use case: outlet aktif lewat port, bukan input client
constructor(private readonly tenant: CurrentTenant) {}
const outletId = this.tenant.outletId;

export const sale = pgTable('sale', { id: text().primaryKey(), outletId: outletIdColumn() });
```

Tambahkan `*.schema.ts` modul ke `src/database/schema.ts`. Semua rute butuh login kecuali `@AllowAnonymous()`.
Untuk job/script tanpa HTTP, bungkus dengan `TenantRunner.run(store, fn)`.

## 6. Aturan penting

- Outlet `suspended`: tertutup untuk staf, tetap terbuka untuk owner/super_admin.
- Permission kode yang dihapus dari kode ditandai `active = false` (tidak dihapus), jadi role yang memegangnya tidak rusak.
- Role yang masih dipakai anggota outlet tidak bisa dihapus (`ROLE_IN_USE`).
- Deteksi metadata di `TransformInterceptor` bersifat struktural (objek berisi `data` dan `metadata`); gunakan `withMetadata()`
  dan hindari DTO biasa yang kebetulan punya kedua properti itu.
- `infrastructure/auth/auth.schema.ts` dibangkitkan: ubah `auth.ts` lalu `pnpm dlx auth@latest generate ...` (lihat script `auth:generate`),
  kemudian `pnpm db:generate`.

## 7. Storefront Next.js yang terpisah

Satu Better Auth untuk dashboard dan storefront. Storefront di origin lain, jadi:
- isi `STOREFRONT_ORIGINS` (pisahkan koma) → dipakai `trustedOrigins` Better Auth dan CORS (`credentials: true`);
- panggil API dengan `credentials: 'include'`; sign-up/sign-in memakai `/api/auth/*` yang sama;
- cara paling sederhana: rewrite Next.js `/api/*` ke backend, sehingga cookie tetap satu origin. Bila memakai subdomain
  berbeda, aktifkan `advanced.crossSubDomainCookies` di `auth.ts`;
- storefront hanya memakai rute publik/pelanggan; semua rute dashboard sudah menolak pelanggan.

**Catatan transaksi**: Better Auth memakai handle database sendiri, jadi pembuatan akun (`UserProvisioner`) tidak ikut
`TransactionManager`. `SetupCompanyUseCase` mengompensasi manual (`companies.release()`) bila pembuatan owner gagal.
