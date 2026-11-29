import { Injectable } from '@nestjs/common';
import { tenantStorage } from './tenant-storage.js';
import type { TenantStore } from '../../application/tenant/tenant-store.js';

/** Membungkus pekerjaan dengan konteks outlet: dipakai interceptor HTTP, dan entry point non-HTTP (job, script). */
@Injectable()
export class TenantRunner {
    run<T>(store: TenantStore, fn: () => T): T {
        return tenantStorage.run(store, fn);
    }
}
