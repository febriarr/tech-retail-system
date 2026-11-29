import { Injectable } from '@nestjs/common';
import type { CompanyRole } from '../../../../../shared/index.js';
import { toCompanyRole } from '../../domain/company/company-role.js';
import { OutletRepository } from '../../domain/outlet/outlet.repository.js';
import { OutletQuery } from '../outlet/outlet.query.js';
import type { AuthenticatedUser } from '../access/authenticated-user.js';
import type { OutletView } from '../outlet/outlet-view.js';
import { toOutletView } from '../outlet/outlet-view.js';

export interface AccessibleOutletView extends OutletView {
    role: string | null;
    viaCompany: boolean;
}

export interface MeView {
    user: { id: string; name: string; email: string };
    companyRole: CompanyRole | null;
    outlets: AccessibleOutletView[];
}

@Injectable()
export class GetMeUseCase {
    constructor(
        private readonly outlets: OutletRepository,
        private readonly memberships: OutletQuery,
    ) {}

    /**
     * Pengguna + outlet yang bisa dipilih di dashboard:
     *  - owner / super_admin: semua outlet;
     *  - staf: outlet tempat menjadi anggota yang AKTIF;
     *  - pelanggan (tanpa peran, tanpa keanggotaan): daftar kosong. Pelanggan tidak terikat ke outlet mana pun.
     */
    async execute(user: AuthenticatedUser): Promise<MeView> {
        const companyRole = toCompanyRole(user.companyRole);
        return {
            user: { id: user.id, name: user.name, email: user.email },
            companyRole,
            outlets:
                companyRole !== null
                    ? await this.allOutlets()
                    : await this.memberOutlets(user.id),
        };
    }

    private async allOutlets(): Promise<AccessibleOutletView[]> {
        return (await this.outlets.list()).map((o) => ({
            ...toOutletView(o),
            role: null,
            viaCompany: true,
        }));
    }

    private async memberOutlets(
        userId: string,
    ): Promise<AccessibleOutletView[]> {
        return (await this.memberships.listMemberships(userId))
            .filter((m) => m.status === 'active')
            .map((m) => ({
                id: m.id,
                slug: m.slug,
                name: m.name,
                status: m.status,
                role: m.roleKey,
                viaCompany: false,
            }));
    }
}
