import { Injectable } from '@nestjs/common';
import {
    CurrentTenant,
    type TenantPermissions,
} from '../../../../common/tenant/current-tenant.js';
import { TenantContext } from './tenant-context.js';

/** Adapter `CurrentTenant` (port untuk modul lain) di atas AsyncLocalStorage milik identity. */
@Injectable()
export class AlsCurrentTenant extends CurrentTenant {
    get outletId(): string {
        return TenantContext.outletId;
    }

    get userId(): string {
        return TenantContext.userId;
    }

    get permissions(): TenantPermissions {
        return TenantContext.current().permissions;
    }

    hasPermission(key: string): boolean {
        return TenantContext.current().permissions.has(key);
    }
}
