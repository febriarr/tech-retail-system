import type { Member } from './member.js';

export abstract class MemberRepository {
    abstract findInOutlet(
        outletId: string,
        memberId: string,
    ): Promise<Member | null>;
    abstract findByUser(
        outletId: string,
        userId: string,
    ): Promise<Member | null>;
    abstract add(member: Member): Promise<void>;
    abstract save(member: Member): Promise<void>;
    abstract delete(memberId: string): Promise<void>;
    /** Jumlah anggota (di semua outlet) yang memegang role itu. */
    abstract countByRole(roleKey: string): Promise<number>;
}
