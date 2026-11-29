import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Put,
} from '@nestjs/common';
import {
    createRoleInputSchema,
    setRolePermissionsInputSchema,
    updateRoleInputSchema,
    type CreateRoleInput,
    type RoleDto,
    type SetRolePermissionsInput,
    type UpdateRoleInput,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { CreateRoleUseCase } from '../../application/role/create-role.use-case.js';
import { DeleteRoleUseCase } from '../../application/role/delete-role.use-case.js';
import { ListRolesUseCase } from '../../application/role/list-roles.use-case.js';
import { SetRolePermissionsUseCase } from '../../application/role/set-role-permissions.use-case.js';
import { UpdateRoleUseCase } from '../../application/role/update-role.use-case.js';
import { CompanyOnly } from '../access/company-only.decorator.js';
import { presentRole } from './role.presenter.js';

/** Pengelolaan role dari frontend. Role dipakai perusahaan-lebar, jadi hanya peran perusahaan. */
@Controller('roles')
@CompanyOnly()
export class RoleController {
    constructor(
        private readonly listRoles: ListRolesUseCase,
        private readonly createRole: CreateRoleUseCase,
        private readonly updateRole: UpdateRoleUseCase,
        private readonly setPermissions: SetRolePermissionsUseCase,
        private readonly deleteRole: DeleteRoleUseCase,
    ) {}

    @Get()
    async list(): Promise<RoleDto[]> {
        return (await this.listRoles.execute()).map(presentRole);
    }

    @Post()
    async create(
        @Body(new ZodPipe(createRoleInputSchema)) body: CreateRoleInput,
    ): Promise<RoleDto> {
        return presentRole(await this.createRole.execute(body));
    }

    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body(new ZodPipe(updateRoleInputSchema)) body: UpdateRoleInput,
    ): Promise<RoleDto> {
        return presentRole(await this.updateRole.execute(id, body));
    }

    @Put(':id/permissions')
    async replacePermissions(
        @Param('id') id: string,
        @Body(new ZodPipe(setRolePermissionsInputSchema))
        body: SetRolePermissionsInput,
    ): Promise<RoleDto> {
        return presentRole(await this.setPermissions.execute(id, body));
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@Param('id') id: string): Promise<void> {
        return this.deleteRole.execute(id);
    }
}
