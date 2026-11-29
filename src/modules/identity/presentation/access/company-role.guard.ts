import {
    Injectable,
    UnauthorizedException,
    type CanActivate,
    type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { CompanyRole } from '../../../../../shared/index.js';
import { assertCompanyRole } from '../../domain/company/company-role.js';
import type { AuthedRequest } from '../request/authed-request.type.js';
import { COMPANY_ROLES_KEY } from './access.metadata.js';

/** Rute tingkat perusahaan: pengguna harus memegang peran perusahaan (atau salah satu dari yang disebut). */
@Injectable()
export class CompanyRoleGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const user = context.switchToHttp().getRequest<AuthedRequest>().user;
        if (!user) throw new UnauthorizedException();

        const allowed =
            this.reflector.getAllAndOverride<
                readonly CompanyRole[] | undefined
            >(COMPANY_ROLES_KEY, [context.getHandler(), context.getClass()]) ??
            [];
        assertCompanyRole(user.companyRole, allowed);
        return true;
    }
}
