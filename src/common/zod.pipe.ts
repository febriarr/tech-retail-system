import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { ValidationException } from './exceptions/validation.exception.js';

/** Validasi body/query/param dengan skema zod; hasilnya bertipe `z.infer<S>`. */
export class ZodPipe<S extends z.ZodType> implements PipeTransform<
    unknown,
    z.infer<S>
> {
    constructor(private readonly schema: S) {}
    transform(value: unknown): z.infer<S> {
        const result = this.schema.safeParse(value);
        if (!result.success) {
            throw new ValidationException(
                result.error.issues.map((i) => ({
                    path: i.path.join('.'),
                    message: i.message,
                })),
            );
        }
        return result.data;
    }
}
