import { z } from 'zod';
import { ROLE_KEY_PATTERN } from './roles.js';

export const roleSchema = z.object({
    id: z.string().nullable(),
    key: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    /** true = bawaan sistem (owner, super_admin): tidak bisa diubah/dihapus. */
    isSystem: z.boolean(),
    /** `['*']` untuk role bawaan sistem. */
    permissions: z.array(z.string()),
});
export type RoleDto = z.infer<typeof roleSchema>;

export const createRoleInputSchema = z.object({
    key: z.string().regex(ROLE_KEY_PATTERN),
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(200).optional(),
    permissions: z.array(z.string()).default([]),
});
export type CreateRoleInput = z.infer<typeof createRoleInputSchema>;

export const updateRoleInputSchema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(200).nullable().optional(),
});
export type UpdateRoleInput = z.infer<typeof updateRoleInputSchema>;

/** Mengganti seluruh permission sebuah role. */
export const setRolePermissionsInputSchema = z.object({
    permissions: z.array(z.string()),
});
export type SetRolePermissionsInput = z.infer<
    typeof setRolePermissionsInputSchema
>;
