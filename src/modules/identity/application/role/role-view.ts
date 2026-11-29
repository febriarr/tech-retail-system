import { ALL_PERMISSIONS } from '../../../../../shared/index.js';
import { SYSTEM_ROLES } from '../../domain/access/system-roles.js';
import type { Role } from '../../domain/role/role.js';

export interface RoleView {
    /** null untuk role bawaan sistem (hidup di kode, bukan di tabel). */
    id: string | null;
    key: string;
    name: string;
    description: string | null;
    isSystem: boolean;
    permissions: string[];
}

export const toRoleView = (role: Role): RoleView => ({
    id: role.id,
    key: role.key,
    name: role.name,
    description: role.description,
    isSystem: false,
    permissions: [...role.permissionKeys],
});

/** Role bawaan sistem: tidak punya id, isinya "semua permission". */
export const systemRoleViews = (): RoleView[] =>
    SYSTEM_ROLES.map((r) => ({
        id: null,
        key: r.key,
        name: r.name,
        description: r.description,
        isSystem: true,
        permissions: [ALL_PERMISSIONS],
    }));
