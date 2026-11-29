import type { Role } from './role.js';

export abstract class RoleRepository {
    abstract findById(id: string): Promise<Role | null>;
    abstract findByKey(key: string): Promise<Role | null>;
    /** Semua role buatan frontend, urut nama. Permission yang tidak aktif tidak ikut. */
    abstract list(): Promise<Role[]>;
    /** Gabungan permission AKTIF dari role dengan kunci itu (kunci tak dikenal diabaikan). */
    abstract activePermissionKeys(roleKeys: readonly string[]): Promise<string[]>;
    /** Melempar `RoleKeyTakenError` bila kunci sudah dipakai. Menyimpan role beserta permission-nya secara atomik. */
    abstract add(role: Role): Promise<void>;
    /** Menyimpan perubahan; tautan permission ditulis ulang hanya bila `role.permissionsChanged`. */
    abstract save(role: Role): Promise<void>;
    abstract delete(id: string): Promise<void>;
}
