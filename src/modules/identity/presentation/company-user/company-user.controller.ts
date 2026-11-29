import {
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    Put,
    Query,
} from '@nestjs/common';
import {
    listCompanyUsersQuerySchema,
    setCompanyRoleInputSchema,
    type CompanyUserDto,
    type ListCompanyUsersQuery,
    type SetCompanyRoleInput,
} from '../../../../../shared/index.js';
import { paginationMetadata } from '../../../../common/api-response/pagination-metadata.js';
import {
    withMetadata,
    type WithMetadata,
} from '../../../../common/api-response/with-metadata.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { ListCompanyUsersUseCase } from '../../application/company-user/list-company-users.use-case.js';
import { SetCompanyRoleUseCase } from '../../application/company-user/set-company-role.use-case.js';
import { CompanyOnly } from '../access/company-only.decorator.js';

@Controller('company/users')
export class CompanyUserController {
    constructor(
        private readonly listUsers: ListCompanyUsersUseCase,
        private readonly setRole: SetCompanyRoleUseCase,
    ) {}

    /** Cari pengguna (staf maupun pelanggan) untuk diberi peran. Berhalaman: `metadata` berisi paginasi. */
    @Get()
    @CompanyOnly()
    async list(
        @Query(new ZodPipe(listCompanyUsersQuerySchema))
        query: ListCompanyUsersQuery,
    ): Promise<WithMetadata<CompanyUserDto[]>> {
        const { items, total } = await this.listUsers.execute(query);
        return withMetadata(
            items,
            paginationMetadata({
                page: query.page,
                perPage: query.perPage,
                total,
            }),
        );
    }

    /** Memberi / mencabut super_admin. Hanya owner. */
    @Put(':userId/role')
    @HttpCode(204)
    @CompanyOnly('owner')
    setCompanyRole(
        @Param('userId') userId: string,
        @Body(new ZodPipe(setCompanyRoleInputSchema)) body: SetCompanyRoleInput,
    ): Promise<void> {
        return this.setRole.execute(userId, body.role);
    }
}
