import { Injectable } from '@nestjs/common';
import { asc, count, ilike, or, sql } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import {
    CompanyUserQuery,
    type CompanyUserRecord,
} from '../../application/company-user/company-user.query.js';
import { member, user } from '../auth/auth.schema.js';

/** Mengamankan karakter pola LIKE pada input pencarian. */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class DrizzleCompanyUserQuery extends CompanyUserQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async search(input: {
        q: string | undefined;
        limit: number;
        offset: number;
    }): Promise<{ records: CompanyUserRecord[]; total: number }> {
        const pattern = input.q ? `%${escapeLike(input.q)}%` : undefined;
        const where = pattern
            ? or(ilike(user.email, pattern), ilike(user.name, pattern))
            : undefined;

        const records = await this.context.db
            .select({
                id: user.id,
                name: user.name,
                email: user.email,
                companyRole: user.companyRole,
                outletCount: sql<number>`(select count(*)::int from ${member} where ${member.userId} = ${user.id})`,
            })
            .from(user)
            .where(where)
            .orderBy(asc(user.name), asc(user.id))
            .limit(input.limit)
            .offset(input.offset);

        const totals = await this.context.db
            .select({ total: count() })
            .from(user)
            .where(where);
        return { records, total: totals[0]?.total ?? 0 };
    }
}
