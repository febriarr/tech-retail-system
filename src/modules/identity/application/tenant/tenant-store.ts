import type { CompanyRole } from '../../../../../shared/index.js';
import type { PermissionSet } from '../../domain/access/permission-set.js';

/** Outlet aktif + siapa yang mengaksesnya. Dibentuk SATU kali per request oleh `ResolveTenantUseCase`. */
export interface TenantStore {
    outletId: string;
    outletSlug: string;
    outletName: string;
    userId: string;
    /** Role keanggotaan di outlet ini; null bila bukan anggota. */
    role: string | null;
    companyRole: CompanyRole | null;
    /** true bila akses datang dari peran perusahaan, bukan keanggotaan. */
    viaCompany: boolean;
    permissions: PermissionSet;
}
