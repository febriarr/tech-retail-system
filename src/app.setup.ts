import { Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Env } from './config/env.js';
import { AppExceptionFilter } from './common/exceptions/app-exception.filter.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';

export function configureApp(
    app: NestExpressApplication,
    env: Pick<Env, 'STOREFRONT_ORIGINS'>,
): void {
    app.setGlobalPrefix('api');
    // Storefront (Next.js) di origin lain memanggil API dengan cookie sesi; origin lain tidak diberi izin.
    if (env.STOREFRONT_ORIGINS.length > 0) {
        app.enableCors({
            origin: env.STOREFRONT_ORIGINS,
            credentials: true,
        });
    }
    app.useGlobalFilters(new AppExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor(app.get(Reflector)));
}

export const APP_OPTIONS = { bodyParser: false } as const;
