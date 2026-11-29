import { Injectable } from '@nestjs/common';
import { ProductNotFoundError } from '../../domain/product/product.errors.js';
import { ProductRepository } from '../../domain/product/product.repository.js';
import { VariantNotFoundError } from '../../domain/variant/variant.errors.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';

@Injectable()
export class DeleteVariantUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly variants: VariantRepository,
    ) {}

    async execute(productId: string, variantId: string): Promise<void> {
        const product = await this.products.findById(productId);
        if (!product) throw new ProductNotFoundError();
        const variant = await this.variants.findById(variantId);
        if (variant?.productId !== productId) throw new VariantNotFoundError();

        product.assertCanRemoveVariant(
            await this.variants.findByProduct(productId),
            variantId,
        );
        await this.variants.delete(variantId);
    }
}
