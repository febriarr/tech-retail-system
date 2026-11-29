import { Attribute } from '../../domain/attribute/attribute.js';
import type { attribute, attributeValue } from './attribute.schema.js';

export type AttributeRow = typeof attribute.$inferSelect;
export type AttributeValueRow = typeof attributeValue.$inferSelect;

export const AttributePersistenceMapper = {
    toDomain(
        row: AttributeRow,
        values: readonly AttributeValueRow[],
    ): Attribute {
        return Attribute.restore({
            id: row.id,
            name: row.name,
            values: values.map((v) => ({
                id: v.id,
                value: v.value,
                position: v.position,
            })),
        });
    },

    toRow(entity: Attribute): AttributeRow {
        return { id: entity.id, name: entity.name };
    },

    toValueRows(entity: Attribute): AttributeValueRow[] {
        return entity.values.map((v) => ({
            id: v.id,
            attributeId: entity.id,
            value: v.value,
            position: v.position,
        }));
    },
};
