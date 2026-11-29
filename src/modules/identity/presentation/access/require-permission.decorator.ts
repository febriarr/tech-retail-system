import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../tenant/tenant.guard.js';
import { PERMISSIONS_KEY } from './access.metadata.js';
import { PermissionGuard } from './permission.guard.js';

/**
 * Rute per-outlet yang menuntut SEMUA permission yang disebut (owner / super_admin selalu lolos).
 *
 *   @RequirePermission('sale:create')
 */
export const RequirePermission = (...permissions: string[]) =>
    applyDecorators(
        SetMetadata(PERMISSIONS_KEY, permissions),
        UseGuards(TenantGuard, PermissionGuard),
    );
