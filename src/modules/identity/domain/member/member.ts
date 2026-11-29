import { randomUUID } from 'node:crypto';
import type { PermissionCheck } from '../access/permission-set.js';
import { RoleEscalationError } from '../role/role.errors.js';
import { MemberSelfChangeError } from './member.errors.js';

export interface MemberProps {
    id: string;
    outletId: string;
    userId: string;
    /** Kunci role (`role.key`) keanggotaan di outlet ini. */
    roleKey: string;
    createdAt: Date;
}

/** Siapa yang melakukan perubahan: pengguna dan permission efektifnya di outlet aktif. */
export interface MemberActor {
    userId: string;
    permissions: PermissionCheck;
}

/**
 * Keanggotaan staf di SATU outlet. Aturan anti naik-pangkat:
 *  - hanya boleh menetapkan role yang permission-nya tercakup permission pelaku;
 *  - tidak boleh mengubah/mengeluarkan anggota yang role-nya melebihi pelaku;
 *  - tidak boleh mengubah keanggotaan diri sendiri.
 * Owner / super_admin (permission "semua") lolos semua aturan ini.
 */
export class Member {
    private constructor(private readonly props: MemberProps) {}

    static add(
        input: { outletId: string; userId: string; roleKey: string },
        now: Date = new Date(),
    ): Member {
        return new Member({ id: randomUUID(), ...input, createdAt: now });
    }

    static restore(props: MemberProps): Member {
        return new Member({ ...props });
    }

    /** Pelaku hanya boleh menetapkan role yang permission-nya tercakup miliknya. */
    static assertAssignable(
        actor: PermissionCheck,
        rolePermissions: readonly string[],
    ): void {
        const missing = actor.missing(rolePermissions);
        if (missing.length > 0) throw new RoleEscalationError(missing);
    }

    get id(): string {
        return this.props.id;
    }
    get outletId(): string {
        return this.props.outletId;
    }
    get userId(): string {
        return this.props.userId;
    }
    get roleKey(): string {
        return this.props.roleKey;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }

    /**
     * Anggota ini boleh diubah / dikeluarkan `actor`: bukan dirinya sendiri, dan permission role-nya
     * (`ownPermissions`) tidak melebihi milik pelaku.
     */
    assertManageableBy(
        actor: MemberActor,
        ownPermissions: readonly string[],
    ): void {
        if (this.props.userId === actor.userId) throw new MemberSelfChangeError();
        Member.assertAssignable(actor.permissions, ownPermissions);
    }

    changeRole(roleKey: string): void {
        this.props.roleKey = roleKey;
    }
}
