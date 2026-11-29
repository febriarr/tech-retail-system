import { z } from 'zod';
import { paginationQuerySchema } from './pagination.js';

/** Satu-satunya format yang diterima: client mengompres ke WebP sebelum upload. */
export const MEDIA_CONTENT_TYPE = 'image/webp';

export const requestUploadInputSchema = z.object({
    contentType: z.literal(MEDIA_CONTENT_TYPE),
    /** Ukuran berkas SETELAH dikompres (byte). Diverifikasi ulang server pada konfirmasi. */
    sizeBytes: z.number().int().positive(),
});
export type RequestUploadInput = z.infer<typeof requestUploadInputSchema>;

/** Tiket upload: client mengirim `PUT` langsung ke R2 dengan header persis seperti yang tertera. */
export const uploadTicketSchema = z.object({
    id: z.string(),
    upload: z.object({
        url: z.url(),
        method: z.literal('PUT'),
        headers: z.record(z.string(), z.string()),
    }),
    expiresInSeconds: z.number().int(),
    maxBytes: z.number().int(),
});
export type UploadTicketDto = z.infer<typeof uploadTicketSchema>;

export const mediaSchema = z.object({
    id: z.string(),
    /** URL publik lengkap (domain kustom + path). Database hanya menyimpan path. */
    url: z.url(),
    contentType: z.literal(MEDIA_CONTENT_TYPE),
    sizeBytes: z.number().int(),
    width: z.number().int(),
    height: z.number().int(),
    createdAt: z.string(),
});
export type MediaDto = z.infer<typeof mediaSchema>;

export const listMediaQuerySchema = paginationQuerySchema;
export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
