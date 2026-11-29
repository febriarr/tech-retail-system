import { Injectable } from '@nestjs/common';
import { asc, eq, inArray } from 'drizzle-orm';
import {
    AttributeQuery,
    type AttributeView,
} from '../../application/attribute/attribute.query.js';
import { DbContext } from '../../../transaction/index.js';
import { attribute, attributeValue } from './attribute.schema.js';

@Injectable()
export class DrizzleAttributeQuery extends AttributeQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async list(): Promise<AttributeView[]> {
        const rows = await this.context.db
            .select()
            .from(attribute)
            .orderBy(asc(attribute.name));
        return this.withValues(rows);
    }

    async findById(id: string): Promise<AttributeView | null> {
        const rows = await this.context.db
            .select()
            .from(attribute)
            .where(eq(attribute.id, id));
        return (await this.withValues(rows))[0] ?? null;
    }

    private async withValues(
        rows: Array<typeof attribute.$inferSelect>,
    ): Promise<AttributeView[]> {
        if (rows.length === 0) return [];
        const values = await this.context.db
            .select()
            .from(attributeValue)
            .where(
                inArray(
                    attributeValue.attributeId,
                    rows.map((r) => r.id),
                ),
            )
            .orderBy(asc(attributeValue.position), asc(attributeValue.value));
        return rows.map((r) => ({
            id: r.id,
            name: r.name,
            values: values
                .filter((v) => v.attributeId === r.id)
                .map((v) => ({ id: v.id, value: v.value, position: v.position })),
        }));
    }
}
