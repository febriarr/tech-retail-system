import { Injectable } from '@nestjs/common';
import { MemberRepository } from '../../domain/member/member.repository.js';
import { Role } from '../../domain/role/role.js';
import { RoleNotFoundError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';

@Injectable()
export class DeleteRoleUseCase {
    constructor(
        private readonly roles: RoleRepository,
        private readonly members: MemberRepository,
    ) {}

    async execute(id: string): Promise<void> {
        Role.assertNotSystem(id);
        const role = await this.roles.findById(id);
        if (!role) throw new RoleNotFoundError();
        role.assertDeletable(await this.members.countByRole(role.key));
        await this.roles.delete(role.id);
    }
}
