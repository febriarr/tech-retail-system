import { Injectable } from '@nestjs/common';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { systemRoleViews, toRoleView, type RoleView } from './role-view.js';

@Injectable()
export class ListRolesUseCase {
    constructor(private readonly roles: RoleRepository) {}

    /** Role bawaan sistem (tidak bisa diubah) diikuti role buatan frontend. */
    async execute(): Promise<RoleView[]> {
        const custom = (await this.roles.list()).map(toRoleView);
        return [...systemRoleViews(), ...custom];
    }
}
