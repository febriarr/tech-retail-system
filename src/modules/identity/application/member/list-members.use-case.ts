import { Injectable } from '@nestjs/common';
import { TenantScope } from '../tenant/tenant-scope.js';
import { MemberQuery, type MemberRecord } from './member.query.js';

@Injectable()
export class ListMembersUseCase {
    constructor(
        private readonly members: MemberQuery,
        private readonly scope: TenantScope,
    ) {}

    execute(): Promise<MemberRecord[]> {
        return this.members.listByOutlet(this.scope.current().outletId);
    }
}
