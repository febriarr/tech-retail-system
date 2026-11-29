import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { extname, join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { APP_OPTIONS, configureApp } from './app.setup.js';
import { loadEnv } from './config/env.js';
import type { NextFunction, Request, Response } from 'express';

const projectRoot = import.meta.dirname.endsWith(join('dist', 'src'))
    ? join(import.meta.dirname, '..', '..')
    : join(import.meta.dirname, '..');
const clientRoot = join(projectRoot, 'client');
const sharedRoot = join(projectRoot, 'shared');
const clientDist = join(clientRoot, 'dist');
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(
        AppModule,
        APP_OPTIONS,
    );
    configureApp(app, loadEnv());

    const isApi = (req: Request) =>
        req.path === '/api' || req.path.startsWith('/api/');

    if (isProd) {
        // Production sajikan hasil build React (client/dist) + fallback SPA
        app.useStaticAssets(clientDist, { index: false });
        app.use((req: Request, res: Response, next: NextFunction) => {
            if (req.method !== 'GET' || isApi(req)) return next();

            if (extname(req.path)) {
                return res.status(404).type('text/plain').send('Not Found');
            }

            res.sendFile(join(clientDist, 'index.html'));
        });
    } else {
        const { createServer } = await import('vite');
        const vite = await createServer({
            root: clientRoot,
            appType: 'spa',
            server: {
                middlewareMode: true,
                ws: { server: app.getHttpServer() },
                fs: { strict: true, allow: [clientRoot, sharedRoot] },
            },
        });
        app.use((req: Request, res: Response, next: NextFunction) => {
            isApi(req) ? next() : vite.middlewares(req, res, next);
        });
    }

    await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
