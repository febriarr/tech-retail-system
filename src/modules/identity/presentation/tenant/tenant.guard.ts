import {
    Injectable,
    UnauthorizedException,
    type CanActivate,
    type ExecutionContext,
} from '@nestjs/common';
import { TENANT_HEADER } from '../../../../../shared/index.js';
import { ResolveTenantUseCase } from '../../application/tenant/resolve-tenant.use-case.js';
import type { AuthedRequest } from '../request/authed-request.type.js';

/**
 * Menentukan outlet aktif dari header `X-Tenant-Id` dan MEMVERIFIKASI aksesnya di setiap request.
 * Hasilnya (`req.tenant`) dibungkus `TenantInterceptor` menjadi konteks tenant.
 * Berjalan setelah AuthGuard global, jadi `req.user` sudah ada.
 */
@Injectable()
export class TenantGuard implements CanActivate {
    constructor(private readonly resolveTenant: ResolveTenantUseCase) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest<AuthedRequest>();
        if (req.tenant) return true; // sudah diselesaikan guard lain pada request yang sama

        if (!req.user) throw new UnauthorizedException();
        const header = req.headers[TENANT_HEADER];
        const outletId = (Array.isArray(header) ? header[0] : header)?.trim();
        req.tenant = await this.resolveTenant.execute(req.user, outletId);
        return true;
    }
}
