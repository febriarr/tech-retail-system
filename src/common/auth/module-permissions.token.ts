/**
 * Token DI bersama untuk deklarasi permission sebuah modul. Modul cukup menambah SATU provider:
 *
 *   providers: [{ provide: MODULE_PERMISSIONS, useValue: MEDIA_PERMISSIONS }]
 *
 * Modul identity menemukan semuanya lewat `DiscoveryService` (lihat `PermissionRegistry`) dan menyalinnya ke
 * tabel `permission` saat boot. Modul pemilik permission tidak perlu meng-inject apa pun dari identity.
 */
export const MODULE_PERMISSIONS = Symbol('MODULE_PERMISSIONS');
