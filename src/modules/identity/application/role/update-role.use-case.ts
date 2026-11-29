import { Injectable } from '@nestjs/common';
import type { UpdateRoleInput } from '../../../../../shared/index.js';
import { Role } from '../../domain/role/role.js';
import { RoleNotFoundError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { toRoleView, type RoleView } from './role-view.js';

@Injectable()
export class UpdateRoleUseCase {
    constructor(private readonly roles: RoleRepository) {}

    async execute(id: string, input: UpdateRoleInput): Promise<RoleView> {
        Role.assertNotSystem(id);
        const role = await this.roles.findById(id);
        if (!role) throw new RoleNotFoundError();
        role.update(input);
        await this.roles.save(role);
        return toRoleView(role);
    }
}
