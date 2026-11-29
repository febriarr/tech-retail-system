import type { MemberDto } from '../../../../../shared/index.js';
import type { MemberRecord } from '../../application/member/member.query.js';

export const presentMember = (m: MemberRecord): MemberDto => ({
    id: m.id,
    userId: m.userId,
    name: m.name,
    email: m.email,
    roleKey: m.roleKey,
});
