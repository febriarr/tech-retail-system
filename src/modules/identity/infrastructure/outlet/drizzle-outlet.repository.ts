import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { PG_UNIQUE_VIOLATION, pgErrorCode } from '../../../../database/db.js';
import { DbContext } from '../../../transaction/index.js';
import type { Outlet } from '../../domain/outlet/outlet.js';
import { OutletSlugTakenError } from '../../domain/outlet/outlet.errors.js';
import { OutletRepository } from '../../domain/outlet/outlet.repository.js';
import { organization } from '../auth/auth.schema.js';
import { OutletPersistenceMapper } from './outlet.persistence-mapper.js';

@Injectable()
export class DrizzleOutletRepository extends OutletRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findById(id: string): Promise<Outlet | null> {
        const rows = await this.context.db
            .select()
            .from(organization)
            .where(eq(organization.id, id));
        return rows[0] ? OutletPersistenceMapper.toDomain(rows[0]) : null;
    }

    async slugExists(slug: string): Promise<boolean> {
        const rows = await this.context.db
            .select({ id: organization.id })
            .from(organization)
            .where(eq(organization.slug, slug));
        return rows.length > 0;
    }

    async list(): Promise<Outlet[]> {
        const rows = await this.context.db
            .select()
            .from(organization)
            .orderBy(asc(organization.name));
        return rows.map((r) => OutletPersistenceMapper.toDomain(r));
    }

    async add(outlet: Outlet): Promise<void> {
        try {
            await this.context.db
                .insert(organization)
                .values(OutletPersistenceMapper.toRow(outlet));
        } catch (error) {
            if (pgErrorCode(error) === PG_UNIQUE_VIOLATION) {
                throw new OutletSlugTakenError();
            }
            throw error;
        }
    }

    async save(outlet: Outlet): Promise<void> {
        await this.context.db
            .update(organization)
            .set({ name: outlet.name, status: outlet.status })
            .where(eq(organization.id, outlet.id));
    }
}
