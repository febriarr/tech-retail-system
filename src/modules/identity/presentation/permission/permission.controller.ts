import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Post,
} from '@nestjs/common';
import {
    createPermissionInputSchema,
    type CreatePermissionInput,
    type PermissionDto,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { CreatePermissionUseCase } from '../../application/permission/create-permission.use-case.js';
import { DeletePermissionUseCase } from '../../application/permission/delete-permission.use-case.js';
import { ListPermissionsUseCase } from '../../application/permission/list-permissions.use-case.js';
import { CompanyOnly } from '../access/company-only.decorator.js';
import { presentPermission } from './permission.presenter.js';

/** Katalog permission. Hanya peran perusahaan yang boleh menambah / menghapus. */
@Controller('permissions')
@CompanyOnly()
export class PermissionController {
    constructor(
        private readonly listPermissions: ListPermissionsUseCase,
        private readonly createPermission: CreatePermissionUseCase,
        private readonly deletePermission: DeletePermissionUseCase,
    ) {}

    @Get()
    async list(): Promise<PermissionDto[]> {
        return (await this.listPermissions.execute()).map(presentPermission);
    }

    @Post()
    async create(
        @Body(new ZodPipe(createPermissionInputSchema))
        body: CreatePermissionInput,
    ): Promise<PermissionDto> {
        return presentPermission(await this.createPermission.execute(body));
    }

    @Delete(':key')
    @HttpCode(204)
    remove(@Param('key') key: string): Promise<void> {
        return this.deletePermission.execute(key);
    }
}
