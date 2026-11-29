import type { RoleDto } from '../../../../../shared/index.js';
import type { RoleView } from '../../application/role/role-view.js';

export const presentRole = (v: RoleView): RoleDto => ({
    id: v.id,
    key: v.key,
    name: v.name,
    description: v.description,
    isSystem: v.isSystem,
    permissions: v.permissions,
});
