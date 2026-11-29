import type { PermissionDefinition } from '../../../../common/auth/permission-definition.js';

/** Port: katalog permission yang dideklarasikan kode semua modul. */
export abstract class PermissionCatalog {
    abstract all(): PermissionDefinition[];
}
