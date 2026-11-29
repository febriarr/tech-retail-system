import { z } from 'zod';
import { slugField } from './fields.js';

export const outletStatusSchema = z.enum(['active', 'suspended']);

export const outletSchema = z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    status: outletStatusSchema,
});
export type OutletDto = z.infer<typeof outletSchema>;

export const createOutletInputSchema = z.object({
    name: z.string().trim().min(2).max(120),
    /** Bila kosong dibuat dari nama. */
    slug: slugField.optional(),
});
export type CreateOutletInput = z.infer<typeof createOutletInputSchema>;

export const updateOutletInputSchema = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    status: outletStatusSchema.optional(),
});
export type UpdateOutletInput = z.infer<typeof updateOutletInputSchema>;

/** Daftar publik outlet yang menerima pesanan online (fondasi storefront). */
export const onlineOutletSchema = z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    isDefault: z.boolean(),
});
export type OnlineOutletDto = z.infer<typeof onlineOutletSchema>;

export const setSellsOnlineInputSchema = z.object({ sellsOnline: z.boolean() });
export type SetSellsOnlineInput = z.infer<typeof setSellsOnlineInputSchema>;

export const setDefaultOnlineInputSchema = z.object({
    outletId: z.string().min(1),
});
export type SetDefaultOnlineInput = z.infer<typeof setDefaultOnlineInputSchema>;
