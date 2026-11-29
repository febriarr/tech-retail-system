import type { AttributeDto } from '../../../../../shared/index.js';
import type { AttributeView } from '../../application/attribute/attribute.query.js';

export function presentAttribute(view: AttributeView): AttributeDto {
    return {
        id: view.id,
        name: view.name,
        values: view.values.map((v) => ({
            id: v.id,
            value: v.value,
            position: v.position,
        })),
    };
}
