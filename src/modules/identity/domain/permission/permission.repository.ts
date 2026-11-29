import type { PermissionDefinition } from '../../../../common/auth/permission-definition.js';
import type { Permission } from './permission.js';

export abstract class PermissionRepository {
    abstract listActive(): Promise<Permission[]>;
    abstract find(key: string): Promise<Permission | null>;
    /** Kunci dari `keys` yang ada dan aktif. */
    abstract findActiveKeys(keys: readonly string[]): Promise<string[]>;
    /** Melempar `PermissionKeyTakenError` bila kunci sudah ada. */
    abstract add(permission: Permission): Promise<void>;
    /** Menghapus permission; otomatis tercabut dari semua role. */
    abstract delete(key: string): Promise<void>;
    /**
     * Menyalin katalog dari kode: upsert yang ada, nonaktifkan permission sistem yang sudah tidak ada di kode.
     * Idempoten dan aman untuk multi-instance.
     */
    abstract syncSystem(
        definitions: readonly PermissionDefinition[],
    ): Promise<void>;
}
