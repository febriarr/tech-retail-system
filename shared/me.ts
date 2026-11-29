import { z } from 'zod';
import { COMPANY_ROLES } from './roles.js';

/** Outlet yang bisa dipilih pengguna di dashboard. */
export const accessibleOutletSchema = z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    status: z.enum(['active', 'suspended']),
    /** Role keanggotaan di outlet ini; null bila tidak menjadi anggota. */
    role: z.string().nullable(),
    viaCompany: z.boolean(),
});
export type AccessibleOutletDto = z.infer<typeof accessibleOutletSchema>;

export const meSchema = z.object({
    user: z.object({ id: z.string(), name: z.string(), email: z.string() }),
    companyRole: z.enum(COMPANY_ROLES).nullable(),
    outlets: z.array(accessibleOutletSchema),
});
export type MeDto = z.infer<typeof meSchema>;
