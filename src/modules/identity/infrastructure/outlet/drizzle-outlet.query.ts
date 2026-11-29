import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import {
    OutletQuery,
    type OutletMembershipRecord,
} from '../../application/outlet/outlet.query.js';
import { Outlet } from '../../domain/outlet/outlet.js';
import { member, organization } from '../auth/auth.schema.js';

@Injectable()
export class DrizzleOutletQuery extends OutletQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async listMemberships(userId: string): Promise<OutletMembershipRecord[]> {
        const rows = await this.context.db
            .select({
                id: organization.id,
                slug: organization.slug,
                name: organization.name,
                status: organization.status,
                roleKey: member.role,
            })
            .from(member)
            .innerJoin(organization, eq(member.organizationId, organization.id))
            .where(eq(member.userId, userId))
            .orderBy(asc(organization.name));
        return rows.map((r) => ({ ...r, status: Outlet.toStatus(r.status) }));
    }
}
