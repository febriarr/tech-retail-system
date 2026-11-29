import { Controller, Get } from '@nestjs/common';
import type { RoleDto } from '../../../../../shared/index.js';
import { ListAssignableRolesUseCase } from '../../application/role/list-assignable-roles.use-case.js';
import { RequirePermission } from '../access/require-permission.decorator.js';
import { presentRole } from './role.presenter.js';

/** Daftar role yang bisa dipilih manajer outlet saat menambah / mengubah anggota (tanpa hak mengelola role). */
@Controller('tenant/roles')
export class AssignableRoleController {
    constructor(private readonly listAssignable: ListAssignableRolesUseCase) {}

    @Get()
    @RequirePermission('member:read')
    async list(): Promise<RoleDto[]> {
        return (await this.listAssignable.execute()).map(presentRole);
    }
}
