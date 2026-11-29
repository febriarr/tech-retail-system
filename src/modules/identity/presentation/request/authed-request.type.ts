import type { Request } from 'express';
import type { TenantStore } from '../../application/tenant/tenant-store.js';
import type { AuthUser } from './auth-user.type.js';

/** Request setelah `AuthGuard` (user) dan `TenantGuard` (tenant) berjalan. */
export interface AuthedRequest extends Request {
    user?: AuthUser | null;
    tenant?: TenantStore;
}
