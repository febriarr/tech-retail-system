import { Injectable } from '@nestjs/common';
import type { SetRolePermissionsInput } from '../../../../../shared/index.js';
import { Permission } from '../../domain/permission/permission.js';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';
import { Role } from '../../domain/role/role.js';
import { RoleNotFoundError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { TransactionManager } from '../../../transaction/index.js';
import { toRoleView, type RoleView } from './role-view.js';

@Injectable()
export class SetRolePermissionsUseCase {
    constructor(
        private readonly roles: RoleRepository,
        private readonly permissions: PermissionRepository,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(
        id: string,
        input: SetRolePermissionsInput,
    ): Promise<RoleView> {
        Role.assertNotSystem(id);
        return this.transactions.run(async () => {
            const role = await this.roles.findById(id);
            if (!role) throw new RoleNotFoundError();
            Permission.assertAllActive(
                input.permissions,
                await this.permissions.findActiveKeys(input.permissions),
            );
            role.replacePermissions(input.permissions);
            await this.roles.save(role);
            const saved = await this.roles.findById(id);
            if (!saved) throw new RoleNotFoundError();
            return toRoleView(saved);
        });
    }
}
