import {
    Injectable,
    Logger,
    type OnModuleDestroy,
    type OnModuleInit,
} from '@nestjs/common';
import { CleanupOrphanUploadsUseCase } from '../application/cleanup-orphan-uploads.use-case.js';
import { MediaSettings } from '../application/media-settings.js';

/** Pemicu berkala (setInterval) untuk `CleanupOrphanUploadsUseCase`. Interval 0 = tidak berjalan. */
@Injectable()
export class MediaCleanupScheduler implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(MediaCleanupScheduler.name);
    private timer: NodeJS.Timeout | undefined;

    constructor(
        private readonly cleanup: CleanupOrphanUploadsUseCase,
        private readonly settings: MediaSettings,
    ) {}

    onModuleInit(): void {
        const interval = this.settings.cleanupIntervalMs;
        if (interval === 0) return;
        this.timer = setInterval(() => {
            this.cleanup.execute().catch((error: unknown) => {
                this.logger.error(`Pembersihan media gagal: ${String(error)}`);
            });
        }, interval);
        this.timer.unref();
    }

    onModuleDestroy(): void {
        if (this.timer) clearInterval(this.timer);
    }
}
