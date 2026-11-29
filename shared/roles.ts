/**
 * Peran tingkat perusahaan (`user.companyRole`). Bawaan sistem, TIDAK bisa diubah isinya:
 * pemegangnya otomatis punya SEMUA permission di SEMUA outlet tanpa diundang satu per satu.
 */
export const COMPANY_ROLES = ['owner', 'super_admin'] as const;
export type CompanyRole = (typeof COMPANY_ROLES)[number];

/** Penanda "semua permission". Hanya muncul pada role bawaan sistem. */
export const ALL_PERMISSIONS = '*';

/**
 * Role outlet dibuat bebas dari frontend (tabel `role`), jadi kuncinya string biasa.
 * Kunci ini dicadangkan agar tidak bentrok dengan role bawaan / role default Better Auth.
 */
export const RESERVED_ROLE_KEYS = [
    ...COMPANY_ROLES,
    'admin',
    'member',
    'system',
] as const;

/** Format kunci: huruf kecil, angka, `_` atau `-`; diawali huruf. Kunci tidak bisa diubah setelah dibuat. */
export const ROLE_KEY_PATTERN = /^[a-z][a-z0-9_-]{1,39}$/;

/** Format kunci permission: `resource:action` (huruf kecil, angka, `_`, `.`), mis. `sales:create`, `stock.adjust:approve`. */
export const PERMISSION_KEY_PATTERN =
    /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*:[a-z][a-z0-9_]*$/;

/** Grup untuk permission yang dibuat dari frontend (bukan dari kode). */
export const CUSTOM_PERMISSION_GROUP = 'custom';
