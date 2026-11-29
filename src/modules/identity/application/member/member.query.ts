export interface MemberRecord {
    id: string;
    userId: string;
    name: string;
    email: string;
    roleKey: string;
}

/** Sisi baca anggota outlet (digabung data akun, jadi bukan bagian agregat `Member`). */
export abstract class MemberQuery {
    /** Urut nama. */
    abstract listByOutlet(outletId: string): Promise<MemberRecord[]>;
    abstract findInOutlet(
        outletId: string,
        memberId: string,
    ): Promise<MemberRecord | null>;
}
