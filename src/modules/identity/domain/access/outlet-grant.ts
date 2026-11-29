import type { CompanyRole } from '../../../../../shared/index.js';
import type { PermissionSet } from './permission-set.js';

/** Hak akses seorang pengguna di SATU outlet. */
export interface OutletGrant {
    companyRole: CompanyRole | null;
    /** Role keanggotaan di outlet ini; null bila bukan anggota. */
    role: string | null;
    /** true bila akses datang dari peran perusahaan (owner / super_admin). */
    viaCompany: boolean;
    permissions: PermissionSet;
}
