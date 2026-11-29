import { z } from 'zod';
import { PERMISSION_KEY_PATTERN } from './roles.js';

export const permissionSchema = z.object({
    key: z.string(),
    description: z.string(),
    group: z.string(),
    /** true = berasal dari kode (tidak bisa dihapus). false = dibuat dari frontend. */
    isSystem: z.boolean(),
});
export type PermissionDto = z.infer<typeof permissionSchema>;

export const createPermissionInputSchema = z.object({
    key: z.string().regex(PERMISSION_KEY_PATTERN),
    description: z.string().trim().min(2).max(200),
});
export type CreatePermissionInput = z.infer<typeof createPermissionInputSchema>;
