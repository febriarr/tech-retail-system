import { Controller, Get } from '@nestjs/common';
import type { TenantInfoDto } from '../../../../../shared/index.js';
import { GetTenantInfoUseCase } from '../../application/tenant/get-tenant-info.use-case.js';
import { TenantScoped } from '../access/tenant-scoped.decorator.js';
import { presentTenantInfo } from './tenant.presenter.js';

@Controller('tenant')
export class TenantController {
    constructor(private readonly getTenantInfo: GetTenantInfoUseCase) {}

    /** Outlet aktif (header `X-Tenant-Id`) beserta permission efektif pemanggil, untuk `can()` di frontend. */
    @Get()
    @TenantScoped()
    info(): TenantInfoDto {
        return presentTenantInfo(this.getTenantInfo.execute());
    }
}
