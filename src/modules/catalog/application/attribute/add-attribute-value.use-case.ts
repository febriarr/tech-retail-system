import { Injectable } from '@nestjs/common';
import type { AttributeValueInput } from '../../../../../shared/index.js';
import { TransactionManager } from '../../../transaction/index.js';
import { AttributeNotFoundError } from '../../domain/attribute/attribute.errors.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import { AttributeQuery, type AttributeView } from './attribute.query.js';
import { readAttribute } from './read-attribute.js';

@Injectable()
export class AddAttributeValueUseCase {
    constructor(
        private readonly attributes: AttributeRepository,
        private readonly query: AttributeQuery,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(
        attributeId: string,
        input: AttributeValueInput,
    ): Promise<AttributeView> {
        await this.transactions.run(async () => {
            const attribute =
                await this.attributes.findByIdForUpdate(attributeId);
            if (!attribute) throw new AttributeNotFoundError();
            attribute.addValue(input.value);
            await this.attributes.save(attribute);
        });
        return readAttribute(this.query, attributeId);
    }
}
