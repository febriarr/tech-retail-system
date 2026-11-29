import { Injectable } from '@nestjs/common';
import { OutletRepository } from '../../domain/outlet/outlet.repository.js';
import {
    TenantAccessDeniedError,
    TenantNotFoundError,
    TenantRequiredError,
} from '../../domain/tenant/tenant.errors.js';
import { toCompanyRole } from '../../domain/company/company-role.js';
import { AccessResolver } from '../access/access-resolver.js';
import type { AuthenticatedUser } from '../access/authenticated-user.js';
import type { TenantStore } from './tenant-store.js';

/** Menentukan outlet aktif dari header `X-Tenant-Id` dan MEMVERIFIKASI aksesnya di setiap request. */
@Injectable()
export class ResolveTenantUseCase {
    constructor(
        private readonly outlets: OutletRepository,
        private readonly access: AccessResolver,
    ) {}

    async execute(
        user: AuthenticatedUser,
        outletId: string | undefined,
    ): Promise<TenantStore> {
        if (!outletId) throw new TenantRequiredError();

        const outlet = await this.outlets.findById(outletId);
        if (!outlet) throw new TenantNotFoundError();

        const grant = await this.access.resolve(user, outlet.id);
        if (!grant) throw new TenantAccessDeniedError();
        outlet.assertEnterable(grant.viaCompany);

        return {
            outletId: outlet.id,
            outletSlug: outlet.slug,
            outletName: outlet.name,
            userId: user.id,
            role: grant.role,
            companyRole: toCompanyRole(user.companyRole),
            viaCompany: grant.viaCompany,
            permissions: grant.permissions,
        };
    }
}
