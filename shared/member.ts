import { z } from 'zod';
import { passwordField } from './fields.js';
import { ROLE_KEY_PATTERN } from './roles.js';

export const memberSchema = z.object({
    id: z.string(),
    userId: z.string(),
    name: z.string(),
    email: z.string(),
    roleKey: z.string(),
});
export type MemberDto = z.infer<typeof memberSchema>;

/** Tambah anggota outlet: pakai akun yang sudah ada (`email`), atau buat akun staf baru bila `password` diisi. */
export const addMemberInputSchema = z.object({
    email: z.email(),
    roleKey: z.string().regex(ROLE_KEY_PATTERN),
    name: z.string().trim().min(2).max(120).optional(),
    password: passwordField.optional(),
});
export type AddMemberInput = z.infer<typeof addMemberInputSchema>;

export const updateMemberInputSchema = z.object({
    roleKey: z.string().regex(ROLE_KEY_PATTERN),
});
export type UpdateMemberInput = z.infer<typeof updateMemberInputSchema>;
