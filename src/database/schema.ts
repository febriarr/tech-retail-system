/**
 * Kumpulan semua tabel untuk `drizzle(pool, { schema })`. Tiap modul mendaftarkan `*.schema.ts`-nya di sini.
 * `drizzle.config.ts` membaca `./src/**` lewat glob `*.schema.ts`, jadi file baru otomatis ikut migrasi.
 */
// identity
export * from '../modules/identity/infrastructure/auth/auth.schema.js';
export * from '../modules/identity/infrastructure/company/company.schema.js';
export * from '../modules/identity/infrastructure/permission/permission.schema.js';
export * from '../modules/identity/infrastructure/role/role.schema.js';
// media
export * from '../modules/media/infrastructure/media.schema.js';
// catalog
export * from '../modules/catalog/infrastructure/attribute/attribute.schema.js';
export * from '../modules/catalog/infrastructure/brand/brand.schema.js';
export * from '../modules/catalog/infrastructure/category/category.schema.js';
export * from '../modules/catalog/infrastructure/outlet-catalog/outlet-catalog.schema.js';
export * from '../modules/catalog/infrastructure/product/product.schema.js';
export * from '../modules/catalog/infrastructure/variant/variant.schema.js';
