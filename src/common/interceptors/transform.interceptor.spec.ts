/* oxlint-disable typescript/unbound-method -- handler sengaja dilewatkan sebagai referensi: yang dites adalah metadata pada fungsinya, bukan `this` */
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { withMetadata } from '../api-response/with-metadata.js';
import { SkipTransform } from '../decorators/skip-transform.decorator.js';
import { TransformInterceptor } from './transform.interceptor.js';

class SampleController {
    plain(): void {}

    @SkipTransform()
    raw(): void {}
}

const run = (handler: () => void, value: unknown) => {
    const interceptor = new TransformInterceptor(new Reflector());
    const context = new ExecutionContextHost([], SampleController, handler);
    return firstValueFrom(
        interceptor.intercept(context, { handle: () => of(value) }),
    );
};

describe('TransformInterceptor', () => {
    const controller = new SampleController();

    it('membungkus nilai biasa menjadi { success, data }', async () => {
        expect(await run(controller.plain, { id: 1 })).toEqual({
            success: true,
            data: { id: 1 },
        });
    });

    it('mengubah undefined / void menjadi data: null', async () => {
        expect(await run(controller.plain, undefined)).toEqual({
            success: true,
            data: null,
        });
    });

    it('memindahkan metadata ke luar data', async () => {
        const result = await run(
            controller.plain,
            withMetadata([1, 2], { page: 1 }),
        );
        expect(result).toEqual({
            success: true,
            data: [1, 2],
            metadata: { page: 1 },
        });
    });

    it('tidak menyentuh handler bertanda @SkipTransform()', async () => {
        expect(await run(controller.raw, { id: 1 })).toEqual({ id: 1 });
    });
});
