import type { TenantStore } from './tenant-store.js';

/**
 * Port: konteks tenant aktif lengkap (slug, nama, role). Dipakai use case identity yang butuh lebih dari
 * `CurrentTenant` (port ringan untuk modul lain). Membaca di luar konteks melempar `MissingTenantContextError`.
 */
export abstract class TenantScope {
    abstract current(): TenantStore;
}
