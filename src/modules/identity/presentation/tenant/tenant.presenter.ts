import type { TenantInfoDto } from '../../../../../shared/index.js';
import type { TenantInfoView } from '../../application/tenant/get-tenant-info.use-case.js';

export const presentTenantInfo = (v: TenantInfoView): TenantInfoDto => ({
    ...v,
    enabledModules: [],
    settings: { sellsOnline: false, isDefaultOnline: false },
});
