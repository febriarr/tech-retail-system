import { randomUUID } from 'node:crypto';
import { TenantSuspendedError } from '../tenant/tenant.errors.js';

export type OutletStatus = 'active' | 'suspended';

export interface OutletProps {
    id: string;
    slug: string;
    name: string;
    status: OutletStatus;
    createdAt: Date;
}

/** Outlet = tenant. Outlet `suspended` tertutup untuk staf; owner / super_admin tetap bisa masuk. */
export class Outlet {
    private constructor(private readonly props: OutletProps) {}

    static create(
        input: { name: string; slug: string },
        now: Date = new Date(),
    ): Outlet {
        return new Outlet({
            id: randomUUID(),
            slug: input.slug,
            name: input.name,
            status: 'active',
            createdAt: now,
        });
    }

    static restore(props: OutletProps): Outlet {
        return new Outlet({ ...props });
    }

    /** `status` di database berupa string bebas; di luar `suspended` dianggap `active`. */
    static toStatus(value: string): OutletStatus {
        return value === 'suspended' ? 'suspended' : 'active';
    }

    get id(): string {
        return this.props.id;
    }
    get slug(): string {
        return this.props.slug;
    }
    get name(): string {
        return this.props.name;
    }
    get status(): OutletStatus {
        return this.props.status;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }

    /** Mengubah field yang dikirim saja; `undefined` diabaikan. */
    update(changes: { name?: string; status?: OutletStatus }): void {
        if (changes.name !== undefined) this.props.name = changes.name;
        if (changes.status !== undefined) this.props.status = changes.status;
    }

    /** Outlet nonaktif tertutup untuk staf; peran perusahaan (`viaCompany`) tetap boleh masuk untuk mengaktifkannya lagi. */
    assertEnterable(viaCompany: boolean): void {
        if (this.props.status !== 'active' && !viaCompany) {
            throw new TenantSuspendedError();
        }
    }
}
