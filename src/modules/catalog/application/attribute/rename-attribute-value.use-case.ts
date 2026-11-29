import { Injectable } from '@nestjs/common';
import type { AttributeValueInput } from '../../../../../shared/index.js';
import { TransactionManager } from '../../../transaction/index.js';
import {
    AttributeValueNotFoundError,
} from '../../domain/attribute/attribute.errors.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import { AttributeQuery, type AttributeView } from './attribute.query.js';
import { readAttribute } from './read-attribute.js';

@Injectable()
export class RenameAttributeValueUseCase {
    constructor(
        private readonly attributes: AttributeRepository,
        private readonly query: AttributeQuery,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(
        attributeId: string,
        valueId: string,
        input: AttributeValueInput,
    ): Promise<AttributeView> {
        await this.transactions.run(async () => {
            const attribute =
                await this.attributes.findByIdForUpdate(attributeId);
            // atribut yang tidak ada dan nilai yang bukan miliknya sama-sama "nilai tidak ditemukan"
            if (!attribute) throw new AttributeValueNotFoundError();
            attribute.renameValue(valueId, input.value);
            await this.attributes.save(attribute);
        });
        return readAttribute(this.query, attributeId);
    }
}
