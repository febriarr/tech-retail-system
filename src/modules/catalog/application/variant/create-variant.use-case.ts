import { Injectable } from '@nestjs/common';
import type { CreateVariantInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { TransactionManager } from '../../../transaction/index.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import { ProductNotFoundError } from '../../domain/product/product.errors.js';
import { ProductRepository } from '../../domain/product/product.repository.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';
import { createVariants } from '../../domain/variant/variant-factory.js';
import { assertVariantsFree } from './assert-variants-free.js';
import { VariantQuery } from './variant.query.js';
import { readVariant } from './read-variant.js';
import type { VariantView } from './variant-view.js';

@Injectable()
export class CreateVariantUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly variants: VariantRepository,
        private readonly attributes: AttributeRepository,
        private readonly query: VariantQuery,
        private readonly media: MediaReader,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(
        productId: string,
        input: CreateVariantInput,
    ): Promise<VariantView> {
        const product = await this.products.findById(productId);
        if (!product) throw new ProductNotFoundError();

        const existing = await this.variants.findByProduct(productId);
        const [created] = createVariants(
            {
                productId,
                attributeIds: product.attributeIds,
                attributeOfValue: await this.attributes.findValueOwners(
                    input.optionValueIds,
                ),
                existingCombinations: new Set(
                    existing.map((v) => v.combinationKey),
                ),
                startPosition: await this.variants.nextPosition(productId),
            },
            [input],
        );
        if (!created) throw new Error('createVariants tidak menghasilkan varian');

        await assertVariantsFree(this.variants, [created]);
        await this.media.assertReady([input.imageId]);
        product.assertStillPublishable([...existing, created]);
        await this.transactions.run(() => this.variants.add([created]));
        return readVariant(this.query, this.media, created.id);
    }
}
