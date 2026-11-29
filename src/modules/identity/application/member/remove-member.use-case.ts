import { Injectable } from '@nestjs/common';
import { MemberNotFoundError } from '../../domain/member/member.errors.js';
import { MemberRepository } from '../../domain/member/member.repository.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { TenantScope } from '../tenant/tenant-scope.js';

@Injectable()
export class RemoveMemberUseCase {
    constructor(
        private readonly members: MemberRepository,
        private readonly roles: RoleRepository,
        private readonly scope: TenantScope,
    ) {}

    async execute(memberId: string): Promise<void> {
        const { outletId, userId, permissions } = this.scope.current();
        const member = await this.members.findInOutlet(outletId, memberId);
        if (!member) throw new MemberNotFoundError();
        member.assertManageableBy(
            { userId, permissions },
            await this.roles.activePermissionKeys([member.roleKey]),
        );
        await this.members.delete(member.id);
    }
}
