import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import type { CompanyRole } from '../../../../../shared/index.js';
import { COMPANY_ROLES_KEY } from './access.metadata.js';
import { CompanyRoleGuard } from './company-role.guard.js';

/** Rute tingkat perusahaan (tanpa outlet): hanya peran perusahaan. Tanpa argumen = owner ATAU super_admin. */
export const CompanyOnly = (...roles: CompanyRole[]) =>
    applyDecorators(
        SetMetadata(COMPANY_ROLES_KEY, roles),
        UseGuards(CompanyRoleGuard),
    );
