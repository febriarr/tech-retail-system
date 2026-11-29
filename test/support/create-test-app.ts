import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { APP_OPTIONS, configureApp } from '../../src/app.setup.js';
import { ENV, type Env } from '../../src/config/env.js';
import { ObjectStorage } from '../../src/modules/media/application/object-storage.js';
import { FakeObjectStorage } from './fake-object-storage.js';
import { testEnv } from './test-env.js';

export interface TestApp {
    app: NestExpressApplication;
    storage: FakeObjectStorage;
}

/** Aplikasi utuh (modul, guard, interceptor, filter) di atas database tes dan penyimpanan objek palsu. */
export async function createTestApp(
    env: Env = testEnv,
): Promise<NestExpressApplication> {
    return (await createTestAppWithStorage(env)).app;
}

export async function createTestAppWithStorage(
    env: Env = testEnv,
): Promise<TestApp> {
    const storage = new FakeObjectStorage();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(ENV)
        .useValue(env)
        .overrideProvider(ObjectStorage)
        .useValue(storage)
        .compile();
    const app =
        moduleRef.createNestApplication<NestExpressApplication>(APP_OPTIONS);
    configureApp(app, env);
    await app.init();
    return { app, storage };
}
