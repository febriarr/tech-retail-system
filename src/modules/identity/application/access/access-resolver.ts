import { Injectable } from '@nestjs/common';
import type { OutletGrant } from '../../domain/access/outlet-grant.js';
import { PermissionSet } from '../../domain/access/permission-set.js';
import { toCompanyRole } from '../../domain/company/company-role.js';
import { MemberRepository } from '../../domain/member/member.repository.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import type { AuthenticatedUser } from './authenticated-user.js';

export type { OutletGrant };

@Injectable()
export class AccessResolver {
    constructor(
        private readonly members: MemberRepository,
        private readonly roles: RoleRepository,
    ) {}

    /**
     * Hak akses pengguna di sebuah outlet; null bila tidak punya akses. Dua sumber akses:
     *  1. peran perusahaan (owner / super_admin): semua outlet, semua permission;
     *  2. keanggotaan outlet: permission dari role anggota di outlet itu.
     * Pelanggan (bukan keduanya) tidak punya akses ke outlet mana pun.
     */
    async resolve(
        user: AuthenticatedUser,
        outletId: string,
    ): Promise<OutletGrant | null> {
        const companyRole = toCompanyRole(user.companyRole);
        if (companyRole) {
            return {
                companyRole,
                role: null,
                viaCompany: true,
                permissions: PermissionSet.all(),
            };
        }

        const membership = await this.members.findByUser(outletId, user.id);
        if (!membership) return null;
        return {
            companyRole: null,
            role: membership.roleKey,
            viaCompany: false,
            permissions: PermissionSet.of(
                await this.roles.activePermissionKeys([membership.roleKey]),
            ),
        };
    }
}
