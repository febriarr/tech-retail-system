import { Module } from '@nestjs/common';
import { MODULE_PERMISSIONS } from '../../common/auth/module-permissions.token.js';
import { ENV, type Env } from '../../config/env.js';
import { CleanupOrphanUploadsUseCase } from './application/cleanup-orphan-uploads.use-case.js';
import { ConfirmUploadUseCase } from './application/confirm-upload.use-case.js';
import { DeleteMediaUseCase } from './application/delete-media.use-case.js';
import { GetMediaUseCase } from './application/get-media.use-case.js';
import { ListMediaUseCase } from './application/list-media.use-case.js';
import { MediaReader } from './application/media-reader.js';
import { MediaSettings } from './application/media-settings.js';
import { MediaUrls } from './application/media-urls.js';
import { ObjectStorage } from './application/object-storage.js';
import { RequestUploadUseCase } from './application/request-upload.use-case.js';
import { MediaRepository } from './domain/media.repository.js';
import { DrizzleMediaRepository } from './infrastructure/drizzle-media.repository.js';
import { EnvMediaSettings } from './infrastructure/env-media-settings.js';
import { MediaCleanupScheduler } from './infrastructure/media-cleanup.scheduler.js';
import { PublicBaseUrlMediaUrls } from './infrastructure/public-base-url-media-urls.js';
import { R2ObjectStorage } from './infrastructure/r2-object-storage.js';
import { MEDIA_PERMISSIONS } from './media.permissions.js';
import { MediaController } from './presentation/media.controller.js';

@Module({
    controllers: [MediaController],
    providers: [
        // port -> adapter
        { provide: MediaRepository, useClass: DrizzleMediaRepository },
        {
            provide: ObjectStorage,
            inject: [ENV],
            useFactory: (env: Env) => new R2ObjectStorage(env),
        },
        { provide: MediaSettings, useClass: EnvMediaSettings },
        { provide: MediaUrls, useClass: PublicBaseUrlMediaUrls },
        // use case
        RequestUploadUseCase,
        ConfirmUploadUseCase,
        ListMediaUseCase,
        GetMediaUseCase,
        DeleteMediaUseCase,
        CleanupOrphanUploadsUseCase,
        MediaCleanupScheduler,
        // API untuk modul lain
        MediaReader,
        { provide: MODULE_PERMISSIONS, useValue: MEDIA_PERMISSIONS },
    ],
    exports: [MediaReader],
})
export class MediaModule {}
