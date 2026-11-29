import {
    Injectable,
    type CanActivate,
    type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MissingTenantContextError } from '../../../../common/tenant/missing-tenant-context.error.js';
import { PermissionDeniedError } from '../../domain/permission/permission.errors.js';
import type { AuthedRequest } from '../request/authed-request.type.js';
import { PERMISSIONS_KEY } from './access.metadata.js';

/** Menuntut SEMUA permission dari `@RequirePermission(...)` pada `req.tenant` (diisi `TenantGuard`). */
@Injectable()
export class PermissionGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const required = this.reflector.getAllAndOverride<string[] | undefined>(
            PERMISSIONS_KEY,
            [context.getHandler(), context.getClass()],
        );
        if (!required || required.length === 0) return true;

        const tenant = context
            .switchToHttp()
            .getRequest<AuthedRequest>().tenant;
        if (!tenant) throw new MissingTenantContextError();
        if (tenant.permissions.missing(required).length > 0) {
            throw new PermissionDeniedError(required);
        }
        return true;
    }
}
