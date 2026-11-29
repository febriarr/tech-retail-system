import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../transaction/index.js';
import { AttributeValueNotFoundError } from '../../domain/attribute/attribute.errors.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';

@Injectable()
export class RemoveAttributeValueUseCase {
    constructor(
        private readonly attributes: AttributeRepository,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(attributeId: string, valueId: string): Promise<void> {
        await this.transactions.run(async () => {
            const attribute =
                await this.attributes.findByIdForUpdate(attributeId);
            // atribut yang tidak ada dan nilai yang bukan miliknya sama-sama "nilai tidak ditemukan"
            if (!attribute) throw new AttributeValueNotFoundError();
            attribute.removeValue(valueId);
            await this.attributes.save(attribute);
        });
    }
}
