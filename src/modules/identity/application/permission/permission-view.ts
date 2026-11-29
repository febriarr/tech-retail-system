import type { Permission } from '../../domain/permission/permission.js';

export interface PermissionView {
    key: string;
    description: string;
    group: string;
    isSystem: boolean;
}

export const toPermissionView = (p: Permission): PermissionView => ({
    key: p.key,
    description: p.description,
    group: p.group,
    isSystem: p.isSystem,
});
