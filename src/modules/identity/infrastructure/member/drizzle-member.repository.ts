import { Injectable } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import type { Member } from '../../domain/member/member.js';
import { MemberRepository } from '../../domain/member/member.repository.js';
import { member } from '../auth/auth.schema.js';
import { MemberPersistenceMapper } from './member.persistence-mapper.js';

@Injectable()
export class DrizzleMemberRepository extends MemberRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findInOutlet(
        outletId: string,
        memberId: string,
    ): Promise<Member | null> {
        const rows = await this.context.db
            .select()
            .from(member)
            .where(
                and(
                    eq(member.organizationId, outletId),
                    eq(member.id, memberId),
                ),
            );
        return rows[0] ? MemberPersistenceMapper.toDomain(rows[0]) : null;
    }

    async findByUser(outletId: string, userId: string): Promise<Member | null> {
        const rows = await this.context.db
            .select()
            .from(member)
            .where(
                and(
                    eq(member.organizationId, outletId),
                    eq(member.userId, userId),
                ),
            );
        return rows[0] ? MemberPersistenceMapper.toDomain(rows[0]) : null;
    }

    async add(entity: Member): Promise<void> {
        await this.context.db
            .insert(member)
            .values(MemberPersistenceMapper.toRow(entity));
    }

    async save(entity: Member): Promise<void> {
        await this.context.db
            .update(member)
            .set({ role: entity.roleKey })
            .where(eq(member.id, entity.id));
    }

    async delete(memberId: string): Promise<void> {
        await this.context.db.delete(member).where(eq(member.id, memberId));
    }

    async countByRole(roleKey: string): Promise<number> {
        const rows = await this.context.db
            .select({ total: count() })
            .from(member)
            .where(eq(member.role, roleKey));
        return rows[0]?.total ?? 0;
    }
}
