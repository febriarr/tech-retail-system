import { Injectable } from '@nestjs/common';
import { TenantScope } from '../../application/tenant/tenant-scope.js';
import type { TenantStore } from '../../application/tenant/tenant-store.js';
import { TenantContext } from './tenant-context.js';

/** Adapter `TenantScope` (konteks lengkap untuk use case identity) di atas AsyncLocalStorage. */
@Injectable()
export class AlsTenantScope extends TenantScope {
    current(): TenantStore {
        return TenantContext.current();
    }
}
