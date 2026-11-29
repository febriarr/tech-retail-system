import {
    Injectable,
    type CallHandler,
    type ExecutionContext,
    type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';
import type { ApiSuccessResponse } from '../../../shared/index.js';
import { hasMetadata } from '../api-response/with-metadata.js';
import { SKIP_TRANSFORM_KEY } from '../decorators/skip-transform.decorator.js';

/**
 * Membungkus semua respons sukses menjadi `{ success: true, data, metadata? }`.
 *  - handler mengembalikan nilai biasa            => `data` = nilai itu (`null` bila kosong);
 *  - handler mengembalikan `withMetadata(d, m)`   => `data` = d, `metadata` = m;
 *  - handler / controller bertanda `@SkipTransform()` => dibiarkan apa adanya.
 * Respons gagal dibentuk `AppExceptionFilter` dengan amplop yang sama (`success: false`).
 */
@Injectable()
export class TransformInterceptor<T = unknown> implements NestInterceptor<
    T,
    ApiSuccessResponse<T> | T
> {
    constructor(private readonly reflector: Reflector) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler<T>,
    ): Observable<ApiSuccessResponse<T> | T> {
        const skip = this.reflector.getAllAndOverride<boolean | undefined>(
            SKIP_TRANSFORM_KEY,
            [context.getHandler(), context.getClass()],
        );
        if (skip) return next.handle();
        return next.handle().pipe(
            map((data): ApiSuccessResponse<T> => {
                if (hasMetadata<T>(data)) {
                    return {
                        success: true,
                        data: data.data,
                        metadata: data.metadata,
                    };
                }
                return { success: true, data: (data ?? null) as T };
            }),
        );
    }
}
