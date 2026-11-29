import { z } from 'zod';
import { passwordField } from './fields.js';
import { paginationQuerySchema } from './pagination.js';
import { COMPANY_ROLES } from './roles.js';

export const companyInfoSchema = z.object({ name: z.string().nullable() });
export type CompanyInfoDto = z.infer<typeof companyInfoSchema>;

export const setupInputSchema = z.object({
    companyName: z.string().trim().min(2).max(120),
    ownerName: z.string().trim().min(2).max(120),
    email: z.email(),
    password: passwordField,
});
export type SetupInput = z.infer<typeof setupInputSchema>;

export const setupStatusSchema = z.object({ isSetup: z.boolean() });
export type SetupStatusDto = z.infer<typeof setupStatusSchema>;

/** Pengguna (global) beserta posisinya di perusahaan. Pengguna tanpa peran apa pun = pelanggan. */
export const companyUserSchema = z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    companyRole: z.enum(COMPANY_ROLES).nullable(),
    outletCount: z.number().int(),
});
export type CompanyUserDto = z.infer<typeof companyUserSchema>;

export const listCompanyUsersQuerySchema = paginationQuerySchema.extend({
    /** Cari berdasarkan nama atau email. */
    q: z.string().trim().max(100).optional(),
});
export type ListCompanyUsersQuery = z.infer<typeof listCompanyUsersQuerySchema>;

/** `null` mencabut peran perusahaan. Peran owner tidak diberikan lewat API ini. */
export const setCompanyRoleInputSchema = z.object({
    role: z.literal('super_admin').nullable(),
});
export type SetCompanyRoleInput = z.infer<typeof setCompanyRoleInputSchema>;
