import type { PermissionDto } from '../../../../../shared/index.js';
import type { PermissionView } from '../../application/permission/permission-view.js';

export const presentPermission = (v: PermissionView): PermissionDto => ({
    key: v.key,
    description: v.description,
    group: v.group,
    isSystem: v.isSystem,
});
