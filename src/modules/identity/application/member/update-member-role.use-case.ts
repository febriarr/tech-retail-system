import { Injectable } from '@nestjs/common';
import type { UpdateMemberInput } from '../../../../../shared/index.js';
import { Member } from '../../domain/member/member.js';
import { MemberNotFoundError } from '../../domain/member/member.errors.js';
import { MemberRepository } from '../../domain/member/member.repository.js';
import { RoleNotFoundError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { TransactionManager } from '../../../transaction/index.js';
import { TenantScope } from '../tenant/tenant-scope.js';
import { MemberQuery, type MemberRecord } from './member.query.js';

@Injectable()
export class UpdateMemberRoleUseCase {
    constructor(
        private readonly members: MemberRepository,
        private readonly memberQuery: MemberQuery,
        private readonly roles: RoleRepository,
        private readonly transactions: TransactionManager,
        private readonly scope: TenantScope,
    ) {}

    async execute(
        memberId: string,
        input: UpdateMemberInput,
    ): Promise<MemberRecord> {
        const { outletId, userId, permissions } = this.scope.current();
        return this.transactions.run(async () => {
            const member = await this.members.findInOutlet(outletId, memberId);
            if (!member) throw new MemberNotFoundError();
            member.assertManageableBy(
                { userId, permissions },
                await this.roles.activePermissionKeys([member.roleKey]),
            );

            const role = await this.roles.findByKey(input.roleKey);
            if (!role) throw new RoleNotFoundError();
            Member.assertAssignable(permissions, role.permissionKeys);

            member.changeRole(role.key);
            await this.members.save(member);

            const record = await this.memberQuery.findInOutlet(outletId, memberId);
            if (!record) throw new MemberNotFoundError();
            return record;
        });
    }
}
