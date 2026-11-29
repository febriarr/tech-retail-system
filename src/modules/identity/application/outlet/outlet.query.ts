import type { OutletStatus } from '../../domain/outlet/outlet.js';

export interface OutletMembershipRecord {
    id: string;
    slug: string;
    name: string;
    status: OutletStatus;
    /** Kunci role pengguna di outlet ini. */
    roleKey: string;
}

/** Sisi baca outlet. */
export abstract class OutletQuery {
    /** Outlet tempat pengguna menjadi anggota, urut nama. */
    abstract listMemberships(userId: string): Promise<OutletMembershipRecord[]>;
}
