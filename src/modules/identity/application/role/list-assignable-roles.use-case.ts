import { Injectable } from '@nestjs/common';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { toRoleView, type RoleView } from './role-view.js';

/** Hanya role buatan frontend: yang bisa ditetapkan ke anggota outlet. */
@Injectable()
export class ListAssignableRolesUseCase {
    constructor(private readonly roles: RoleRepository) {}

    async execute(): Promise<RoleView[]> {
        return (await this.roles.list()).map(toRoleView);
    }
}
