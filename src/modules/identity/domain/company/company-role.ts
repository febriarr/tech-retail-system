import { COMPANY_ROLES, type CompanyRole } from '../../../../../shared/index.js';
import { CompanyRoleForbiddenError } from './company.errors.js';

/** Menyempitkan nilai mentah `user.companyRole` (string dari database) menjadi peran yang dikenal, atau null. */
export function toCompanyRole(value: unknown): CompanyRole | null {
    return COMPANY_ROLES.find((r) => r === value) ?? null;
}

/**
 * Pengguna harus memegang peran perusahaan (atau salah satu dari `allowed` bila diisi).
 * Mengembalikan perannya; melempar `CompanyRoleForbiddenError` bila tidak.
 */
export function assertCompanyRole(
    value: unknown,
    allowed: readonly CompanyRole[] = [],
): CompanyRole {
    const role = toCompanyRole(value);
    if (!role || (allowed.length > 0 && !allowed.includes(role))) {
        throw new CompanyRoleForbiddenError();
    }
    return role;
}
