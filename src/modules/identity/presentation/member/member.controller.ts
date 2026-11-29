import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
} from '@nestjs/common';
import {
    addMemberInputSchema,
    updateMemberInputSchema,
    type AddMemberInput,
    type MemberDto,
    type UpdateMemberInput,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { AddMemberUseCase } from '../../application/member/add-member.use-case.js';
import { ListMembersUseCase } from '../../application/member/list-members.use-case.js';
import { RemoveMemberUseCase } from '../../application/member/remove-member.use-case.js';
import { UpdateMemberRoleUseCase } from '../../application/member/update-member-role.use-case.js';
import { RequirePermission } from '../access/require-permission.decorator.js';
import { presentMember } from './member.presenter.js';

/** Anggota outlet aktif (header `X-Tenant-Id`). Dikelola dengan permission dinamis, bukan peran tetap. */
@Controller('tenant/members')
export class MemberController {
    constructor(
        private readonly listMembers: ListMembersUseCase,
        private readonly addMember: AddMemberUseCase,
        private readonly updateRole: UpdateMemberRoleUseCase,
        private readonly removeMember: RemoveMemberUseCase,
    ) {}

    @Get()
    @RequirePermission('member:read')
    async list(): Promise<MemberDto[]> {
        return (await this.listMembers.execute()).map(presentMember);
    }

    @Post()
    @RequirePermission('member:create')
    async add(
        @Body(new ZodPipe(addMemberInputSchema)) body: AddMemberInput,
    ): Promise<MemberDto> {
        return presentMember(await this.addMember.execute(body));
    }

    @Patch(':memberId')
    @RequirePermission('member:update')
    async update(
        @Param('memberId') memberId: string,
        @Body(new ZodPipe(updateMemberInputSchema)) body: UpdateMemberInput,
    ): Promise<MemberDto> {
        return presentMember(await this.updateRole.execute(memberId, body));
    }

    @Delete(':memberId')
    @HttpCode(204)
    @RequirePermission('member:delete')
    remove(@Param('memberId') memberId: string): Promise<void> {
        return this.removeMember.execute(memberId);
    }
}
