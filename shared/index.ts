/**
 * Kontrak yang AMAN dibagi antara backend dan client (dashboard/storefront).
 *
 * Aturan keras (dijaga tes `test/boundaries.spec.ts` dan lint):
 *  - hanya boleh mengimpor `zod` dan file di folder ini;
 *  - tidak boleh mengimpor apa pun dari `src/` (backend) atau paket server (nestjs, drizzle, better-auth, pg, express).
 * Isi: bentuk request/response, kunci module, peran, kode error. Bukan logika bisnis, bukan skema database.
 * Satu file = satu domain.
 */
export * from './api-response.js';
export * from './company.js';
export * from './errors.js';
export * from './fields.js';
export * from './me.js';
export * from './media.js';
export * from './member.js';
export * from './module.js';
export * from './outlet.js';
export * from './pagination.js';
export * from './permission.js';
export * from './role.js';
export * from './roles.js';
export * from './tenant.js';
export * from './catalog.js';
