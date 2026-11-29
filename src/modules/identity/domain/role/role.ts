import { randomUUID } from 'node:crypto';
import { RESERVED_ROLE_KEYS } from '../../../../../shared/index.js';
import {
    RoleImmutableError,
    RoleInUseError,
    RoleKeyReservedError,
} from './role.errors.js';

export interface RoleProps {
    id: string;
    key: string;
    name: string;
    description: string | null;
    /** Semua permission yang tertaut ke role ini. */
    permissionKeys: string[];
}

const isReserved = (value: string): boolean =>
    (RESERVED_ROLE_KEYS as readonly string[]).includes(value);

/**
 * Role buatan frontend (berlaku perusahaan-lebar), dipakai sebagai role keanggotaan outlet.
 * Role bawaan `owner` / `super_admin` TIDAK pernah menjadi `Role`: mereka konstanta (`SYSTEM_ROLES`).
 */
export class Role {
    private permissionsDirty = false;

    private constructor(private readonly props: RoleProps) {}

    static create(input: {
        key: string;
        name: string;
        description: string | null;
        permissionKeys: readonly string[];
    }): Role {
        if (isReserved(input.key)) throw new RoleKeyReservedError();
        const role = new Role({
            id: randomUUID(),
            key: input.key,
            name: input.name,
            description: input.description,
            permissionKeys: [...new Set(input.permissionKeys)],
        });
        role.permissionsDirty = true;
        return role;
    }

    static restore(props: RoleProps): Role {
        return new Role({ ...props, permissionKeys: [...props.permissionKeys] });
    }

    /**
     * `owner` / `super_admin` tidak punya id di tabel; menyebutnya (di URL) dijawab "tidak bisa diubah",
     * bukan "tidak ada".
     */
    static assertNotSystem(idOrKey: string): void {
        if (isReserved(idOrKey)) throw new RoleImmutableError();
    }

    get id(): string {
        return this.props.id;
    }
    get key(): string {
        return this.props.key;
    }
    get name(): string {
        return this.props.name;
    }
    get description(): string | null {
        return this.props.description;
    }
    get permissionKeys(): readonly string[] {
        return this.props.permissionKeys;
    }
    /** true bila daftar permission diganti sejak dimuat; repository hanya menulis ulang tautan bila true. */
    get permissionsChanged(): boolean {
        return this.permissionsDirty;
    }

    /** Mengubah field yang dikirim saja; `undefined` diabaikan, `null` mengosongkan deskripsi. */
    update(changes: { name?: string; description?: string | null }): void {
        if (changes.name !== undefined) this.props.name = changes.name;
        if (changes.description !== undefined) {
            this.props.description = changes.description;
        }
    }

    replacePermissions(keys: readonly string[]): void {
        this.props.permissionKeys = [...new Set(keys)];
        this.permissionsDirty = true;
    }

    /** Role yang masih dipakai anggota outlet tidak boleh dihapus. */
    assertDeletable(memberCount: number): void {
        if (memberCount > 0) throw new RoleInUseError({ members: memberCount });
    }
}
