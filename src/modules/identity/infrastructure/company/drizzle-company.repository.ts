import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import type { Company } from '../../domain/company/company.js';
import { CompanyRepository } from '../../domain/company/company.repository.js';
import { CompanyPersistenceMapper } from './company.persistence-mapper.js';
import { company, COMPANY_ROW_ID } from './company.schema.js';

@Injectable()
export class DrizzleCompanyRepository extends CompanyRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async find(): Promise<Company | null> {
        const rows = await this.context.db
            .select()
            .from(company)
            .where(eq(company.id, COMPANY_ROW_ID));
        return rows[0] ? CompanyPersistenceMapper.toDomain(rows[0]) : null;
    }

    /** Primary key tetap (`COMPANY_ROW_ID`) menolak setup yang berlomba. */
    async tryFound(entity: Company): Promise<boolean> {
        const rows = await this.context.db
            .insert(company)
            .values({
                id: COMPANY_ROW_ID,
                name: entity.name,
                ownerUserId: entity.ownerUserId,
                createdAt: entity.createdAt,
            })
            .onConflictDoNothing()
            .returning({ id: company.id });
        return rows.length > 0;
    }

    async save(entity: Company): Promise<void> {
        await this.context.db
            .update(company)
            .set({ name: entity.name, ownerUserId: entity.ownerUserId })
            .where(eq(company.id, COMPANY_ROW_ID));
    }

    async release(): Promise<void> {
        await this.context.db
            .delete(company)
            .where(eq(company.id, COMPANY_ROW_ID));
    }
}
