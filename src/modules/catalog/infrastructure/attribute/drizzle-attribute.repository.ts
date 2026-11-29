import { Injectable } from '@nestjs/common';
import { asc, eq, inArray } from 'drizzle-orm';
import {
    PG_FOREIGN_KEY_VIOLATION,
    PG_UNIQUE_VIOLATION,
    pgErrorCode,
    pgUniqueViolation,
} from '../../../../database/db.js';
import { DbContext, TransactionManager } from '../../../transaction/index.js';
import {
    AttributeExistsError,
    AttributeInUseError,
    AttributeNotFoundError,
    AttributeValueExistsError,
} from '../../domain/attribute/attribute.errors.js';
import type { Attribute } from '../../domain/attribute/attribute.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import {
    AttributePersistenceMapper,
    type AttributeRow,
} from './attribute.persistence-mapper.js';
import { attribute, attributeValue } from './attribute.schema.js';

@Injectable()
export class DrizzleAttributeRepository extends AttributeRepository {
    constructor(
        private readonly context: DbContext,
        private readonly transactions: TransactionManager,
    ) {
        super();
    }

    async findById(id: string): Promise<Attribute | null> {
        const rows = await this.context.db
            .select()
            .from(attribute)
            .where(eq(attribute.id, id));
        return this.hydrateOne(rows[0]);
    }

    async findByIdForUpdate(id: string): Promise<Attribute | null> {
        const rows = await this.context.db
            .select()
            .from(attribute)
            .where(eq(attribute.id, id))
            .for('update');
        return this.hydrateOne(rows[0]);
    }

    async findByIds(ids: readonly string[]): Promise<Attribute[]> {
        if (ids.length === 0) return [];
        const rows = await this.context.db
            .select()
            .from(attribute)
            .where(inArray(attribute.id, [...ids]));
        return this.hydrate(rows);
    }

    async findValueOwners(
        valueIds: readonly string[],
    ): Promise<Map<string, string>> {
        if (valueIds.length === 0) return new Map();
        const rows = await this.context.db
            .select({ id: attributeValue.id, attributeId: attributeValue.attributeId })
            .from(attributeValue)
            .where(inArray(attributeValue.id, [...valueIds]));
        return new Map(rows.map((r) => [r.id, r.attributeId]));
    }

    async add(entity: Attribute): Promise<void> {
        try {
            await this.transactions.run(async () => {
                await this.context.db
                    .insert(attribute)
                    .values(AttributePersistenceMapper.toRow(entity));
                const values = AttributePersistenceMapper.toValueRows(entity);
                if (values.length > 0) {
                    await this.context.db.insert(attributeValue).values(values);
                }
            });
        } catch (error) {
            throw translate(error);
        }
    }

    async save(entity: Attribute): Promise<void> {
        try {
            await this.transactions.run(async () => {
                const { id, name } = AttributePersistenceMapper.toRow(entity);
                const updated = await this.context.db
                    .update(attribute)
                    .set({ name })
                    .where(eq(attribute.id, id))
                    .returning({ id: attribute.id });
                if (updated.length === 0) throw new AttributeNotFoundError();

                const stored = await this.context.db
                    .select()
                    .from(attributeValue)
                    .where(eq(attributeValue.attributeId, id));
                const storedById = new Map(stored.map((v) => [v.id, v]));
                const desired = AttributePersistenceMapper.toValueRows(entity);
                const desiredIds = new Set(desired.map((v) => v.id));

                const removed = stored
                    .filter((v) => !desiredIds.has(v.id))
                    .map((v) => v.id);
                if (removed.length > 0) {
                    await this.context.db
                        .delete(attributeValue)
                        .where(inArray(attributeValue.id, removed));
                }
                for (const value of desired) {
                    const current = storedById.get(value.id);
                    if (!current) {
                        await this.context.db.insert(attributeValue).values(value);
                    } else if (
                        current.value !== value.value ||
                        current.position !== value.position
                    ) {
                        await this.context.db
                            .update(attributeValue)
                            .set({ value: value.value, position: value.position })
                            .where(eq(attributeValue.id, value.id));
                    }
                }
            });
        } catch (error) {
            throw translate(error);
        }
    }

    async delete(id: string): Promise<void> {
        try {
            await this.context.db.delete(attribute).where(eq(attribute.id, id));
        } catch (error) {
            throw translate(error);
        }
    }

    private async hydrateOne(
        row: AttributeRow | undefined,
    ): Promise<Attribute | null> {
        if (!row) return null;
        return (await this.hydrate([row]))[0] ?? null;
    }

    private async hydrate(rows: AttributeRow[]): Promise<Attribute[]> {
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
        return rows.map((row) =>
            AttributePersistenceMapper.toDomain(
                row,
                values.filter((v) => v.attributeId === row.id),
            ),
        );
    }
}

/** Unik pada nilai -> `AttributeValueExistsError`, pada nama -> `AttributeExistsError`; FK -> dipakai. */
function translate(error: unknown): unknown {
    const code = pgErrorCode(error);
    if (code === PG_FOREIGN_KEY_VIOLATION) return new AttributeInUseError();
    if (code === PG_UNIQUE_VIOLATION) {
        return pgUniqueViolation(error).constraint === 'attribute_value_unique'
            ? new AttributeValueExistsError()
            : new AttributeExistsError();
    }
    return error;
}
