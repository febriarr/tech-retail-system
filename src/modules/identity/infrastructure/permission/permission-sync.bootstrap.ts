import {
    Injectable,
    Logger,
    type OnApplicationBootstrap,
} from '@nestjs/common';
import { SyncSystemPermissionsUseCase } from '../../application/permission/sync-system-permissions.use-case.js';

/** Menjalankan sinkronisasi katalog permission saat boot. */
@Injectable()
export class PermissionSyncBootstrap implements OnApplicationBootstrap {
    private readonly logger = new Logger(PermissionSyncBootstrap.name);

    constructor(private readonly sync: SyncSystemPermissionsUseCase) {}

    async onApplicationBootstrap(): Promise<void> {
        const total = await this.sync.execute();
        this.logger.log(`${total} permission sistem disinkronkan`);
    }
}
