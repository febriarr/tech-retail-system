import { MissingTenantContextError } from '../../../../common/tenant/missing-tenant-context.error.js';
import { tenantStorage } from './tenant-storage.js';
import type { TenantStore } from '../../application/tenant/tenant-store.js';

/**
 * Akses konteks outlet dari mana saja (service, repository) tanpa melempar parameter:
 *
 *   const outletId = TenantContext.outletId;   // melempar MissingTenantContextError bila di luar konteks
 *
 * Outlet SELALU berasal dari guard yang sudah memverifikasi akses, tidak pernah dari body/query.
 */
export const TenantContext = {
    current(): TenantStore {
        const store = tenantStorage.getStore();
        if (!store) throw new MissingTenantContextError();
        return store;
    },
    tryCurrent(): TenantStore | undefined {
        return tenantStorage.getStore();
    },
    get outletId(): string {
        return TenantContext.current().outletId;
    },
    get userId(): string {
        return TenantContext.current().userId;
    },
};
