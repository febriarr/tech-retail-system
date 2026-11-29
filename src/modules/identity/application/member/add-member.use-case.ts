import { Injectable } from '@nestjs/common';
import type { AddMemberInput } from '../../../../../shared/index.js';
import { Member } from '../../domain/member/member.js';
import { MemberExistsError, MemberNotFoundError } from '../../domain/member/member.errors.js';
import { MemberRepository } from '../../domain/member/member.repository.js';
import { RoleNotFoundError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { UserNotFoundError } from '../../domain/user/user.errors.js';
import { User } from '../../domain/user/user.js';
import { UserRepository } from '../../domain/user/user.repository.js';
import { TransactionManager } from '../../../transaction/index.js';
import { TenantScope } from '../tenant/tenant-scope.js';
import { UserProvisioner } from '../user/user-provisioner.js';
import { MemberQuery, type MemberRecord } from './member.query.js';

@Injectable()
export class AddMemberUseCase {
    constructor(
        private readonly members: MemberRepository,
        private readonly memberQuery: MemberQuery,
        private readonly users: UserRepository,
        private readonly roles: RoleRepository,
        private readonly provisioner: UserProvisioner,
        private readonly transactions: TransactionManager,
        private readonly scope: TenantScope,
    ) {}

    async execute(input: AddMemberInput): Promise<MemberRecord> {
        const { outletId, permissions } = this.scope.current();
        const role = await this.roles.findByKey(input.roleKey);
        if (!role) throw new RoleNotFoundError();
        Member.assertAssignable(permissions, role.permissionKeys);

        return this.transactions.run(async () => {
            const userId = await this.resolveUserId(input, outletId);
            const member = Member.add({ outletId, userId, roleKey: role.key });
            await this.members.add(member);
            const record = await this.memberQuery.findInOutlet(
                outletId,
                member.id,
            );
            if (!record) throw new MemberNotFoundError();
            return record;
        });
    }

    /** Akun yang sudah ada dipakai apa adanya; akun baru hanya dibuat bila `password` diberikan. */
    private async resolveUserId(
        input: AddMemberInput,
        outletId: string,
    ): Promise<string> {
        const existing = await this.users.findByEmail(
            User.normalizeEmail(input.email),
        );
        if (existing) {
            if (await this.members.findByUser(outletId, existing.id)) {
                throw new MemberExistsError();
            }
            return existing.id;
        }
        if (!input.password) throw new UserNotFoundError();
        const created = await this.provisioner.createWithPassword({
            name: input.name ?? input.email.split('@')[0] ?? input.email,
            email: input.email,
            password: input.password,
        });
        return created.id;
    }
}
