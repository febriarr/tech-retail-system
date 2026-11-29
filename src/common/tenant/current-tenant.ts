/** Permission efektif pengguna aktif di outlet aktif. */
export interface TenantPermissions {
    has(key: string): boolean;
    /** Permission dari `required` yang TIDAK dimiliki. Kosong berarti semuanya tercakup. */
    missing(required: readonly string[]): string[];
}

/**
 * Port: outlet (tenant) dan pengguna yang sedang aktif pada eksekusi ini.
 *
 * Use case modul mana pun menyuntikkan `CurrentTenant` alih-alih menerima `outletId` dari input client atau
 * melempar parameter antar fungsi. Implementasinya (AsyncLocalStorage) dimiliki modul identity; nilainya
 * dibentuk SATU kali per request oleh `TenantGuard` setelah akses diverifikasi.
 *
 * Membaca di luar konteks tenant (mis. job tanpa `TenantRunner`) melempar `MissingTenantContextError`.
 */
export abstract class CurrentTenant {
    abstract get outletId(): string;
    abstract get userId(): string;
    abstract get permissions(): TenantPermissions;
    /** true bila pengguna aktif memegang permission itu di outlet aktif (owner/super_admin selalu true). */
    abstract hasPermission(key: string): boolean;
}
