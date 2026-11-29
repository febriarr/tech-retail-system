import type { CompanyRole } from '../../../../../shared/index.js';
import { toCompanyRole } from '../../domain/company/company-role.js';
import type { CompanyUserRecord } from './company-user.query.js';

export interface CompanyUserView {
    id: string;
    name: string;
    email: string;
    companyRole: CompanyRole | null;
    outletCount: number;
}

export const toCompanyUserView = (r: CompanyUserRecord): CompanyUserView => ({
    id: r.id,
    name: r.name,
    email: r.email,
    companyRole: toCompanyRole(r.companyRole),
    outletCount: r.outletCount,
});
