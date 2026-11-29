import { z } from 'zod';

/** Query string daftar berhalaman: `?page=2&perPage=50`. */
export const paginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Dikirim sebagai `metadata` pada respons daftar berhalaman. */
export const paginationMetadataSchema = z.object({
    page: z.number().int(),
    perPage: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
});
export type PaginationMetadata = z.infer<typeof paginationMetadataSchema>;
