import { z } from 'zod';

/** Header yang dikirim client dashboard untuk menyatakan outlet aktif. Server selalu memverifikasi akses. */
export const TENANT_HEADER = 'x-tenant-id';

export const outletSettingsSchema = z.object({
    sellsOnline: z.boolean(),
    isDefaultOnline: z.boolean(),
});
export type OutletSettingsDto = z.infer<typeof outletSettingsSchema>;

/** Outlet aktif + hak akses pemanggil di dalamnya. */
export const tenantInfoSchema = z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    /** Kunci role keanggotaan di outlet ini; null bila tidak menjadi anggota. */
    role: z.string().nullable(),
    /** true bila akses datang dari peran perusahaan (owner / super_admin). */
    viaCompany: z.boolean(),
    /** Permission efektif (dari role keanggotaan outlet). `['*']` = semua. Dipakai frontend untuk `can()`. */
    permissions: z.array(z.string()),
    enabledModules: z.array(z.string()).default([]),
    settings: outletSettingsSchema.default({
        sellsOnline: false,
        isDefaultOnline: false,
    }),
});
export type TenantInfoDto = z.infer<typeof tenantInfoSchema>;
