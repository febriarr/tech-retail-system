import { Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import {
    MemberQuery,
    type MemberRecord,
} from '../../application/member/member.query.js';
import { member, user } from '../auth/auth.schema.js';

const columns = {
    id: member.id,
    userId: member.userId,
    name: user.name,
    email: user.email,
    roleKey: member.role,
};

@Injectable()
export class DrizzleMemberQuery extends MemberQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    listByOutlet(outletId: string): Promise<MemberRecord[]> {
        return this.context.db
            .select(columns)
            .from(member)
            .innerJoin(user, eq(member.userId, user.id))
            .where(eq(member.organizationId, outletId))
            .orderBy(asc(user.name));
    }

    async findInOutlet(
        outletId: string,
        memberId: string,
    ): Promise<MemberRecord | null> {
        const rows = await this.context.db
            .select(columns)
            .from(member)
            .innerJoin(user, eq(member.userId, user.id))
            .where(
                and(
                    eq(member.organizationId, outletId),
                    eq(member.id, memberId),
                ),
            );
        return rows[0] ?? null;
    }
}
