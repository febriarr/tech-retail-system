import { z } from 'zod';

/** Informasi tambahan di luar `data` (mis. paginasi). */
export const apiMetadataSchema = z.record(z.string(), z.unknown());
export type ApiMetadata = z.infer<typeof apiMetadataSchema>;

/** Bentuk SEMUA respons sukses API: `{ success: true, data, metadata? }`. Respons gagal ada di errors.ts. */
export interface ApiSuccessResponse<T> {
    success: true;
    data: T;
    metadata?: ApiMetadata;
}

/** Skema amplop sukses untuk client: `apiSuccessSchema(meSchema).parse(json).data`. */
export const apiSuccessSchema = <S extends z.ZodType>(data: S) =>
    z.object({
        success: z.literal(true),
        data,
        metadata: apiMetadataSchema.optional(),
    });
