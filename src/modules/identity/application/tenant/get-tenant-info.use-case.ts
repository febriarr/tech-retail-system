import { Injectable } from '@nestjs/common';
import { TenantScope } from './tenant-scope.js';
import type { TenantStore } from './tenant-store.js';

export interface TenantInfoView {
    id: string;
    slug: string;
    name: string;
    role: string | null;
    viaCompany: boolean;
    permissions: string[];
}

/** Outlet aktif beserta permission efektif pemanggil, untuk `can()` di frontend. */
@Injectable()
export class GetTenantInfoUseCase {
    constructor(private readonly scope: TenantScope) {}

    execute(): TenantInfoView {
        const t: TenantStore = this.scope.current();
        return {
            id: t.outletId,
            slug: t.outletSlug,
            name: t.outletName,
            role: t.role,
            viaCompany: t.viaCompany,
            permissions: t.permissions.toArray(),
        };
    }
}
