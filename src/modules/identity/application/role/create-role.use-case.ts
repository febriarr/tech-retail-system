import { Injectable } from '@nestjs/common';
import type { CreateRoleInput } from '../../../../../shared/index.js';
import { Permission } from '../../domain/permission/permission.js';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';
import { Role } from '../../domain/role/role.js';
import { RoleNotFoundError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { TransactionManager } from '../../../transaction/index.js';
import { toRoleView, type RoleView } from './role-view.js';

@Injectable()
export class CreateRoleUseCase {
    constructor(
        private readonly roles: RoleRepository,
        private readonly permissions: PermissionRepository,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(input: CreateRoleInput): Promise<RoleView> {
        const role = Role.create({
            key: input.key,
            name: input.name,
            description: input.description ?? null,
            permissionKeys: input.permissions,
        });
        return this.transactions.run(async () => {
            Permission.assertAllActive(
                role.permissionKeys,
                await this.permissions.findActiveKeys(role.permissionKeys),
            );
            await this.roles.add(role);
            const saved = await this.roles.findById(role.id);
            if (!saved) throw new RoleNotFoundError();
            return toRoleView(saved);
        });
    }
}
