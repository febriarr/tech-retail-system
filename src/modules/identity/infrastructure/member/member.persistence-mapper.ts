import { Member } from '../../domain/member/member.js';
import type { member } from '../auth/auth.schema.js';

type MemberRow = typeof member.$inferSelect;

export class MemberPersistenceMapper {
    static toDomain(row: MemberRow): Member {
        return Member.restore({
            id: row.id,
            outletId: row.organizationId,
            userId: row.userId,
            roleKey: row.role,
            createdAt: row.createdAt,
        });
    }

    static toRow(entity: Member): typeof member.$inferInsert {
        return {
            id: entity.id,
            organizationId: entity.outletId,
            userId: entity.userId,
            role: entity.roleKey,
            createdAt: entity.createdAt,
        };
    }
}
