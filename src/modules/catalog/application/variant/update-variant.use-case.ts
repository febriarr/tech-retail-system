import { Injectable } from '@nestjs/common';
import type { UpdateVariantInput } from '../../../../../shared/index.js';
import { CurrentTenant } from '../../../../common/tenant/current-tenant.js';
import { MediaReader } from '../../../media/index.js';
import { TransactionManager } from '../../../transaction/index.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import { ProductNotFoundError } from '../../domain/product/product.errors.js';
import { ProductRepository } from '../../domain/product/product.repository.js';
import {
    VariantBarcodeTakenError,
    VariantNotFoundError,
    VariantSkuTakenError,
} from '../../domain/variant/variant.errors.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';
import {
    assertCombinationFree,
    resolveOptions,
} from '../../domain/variant/variant-factory.js';
import { PermissionDeniedError } from '../permission-denied.error.js';
import { VariantQuery } from './variant.query.js';
import { readVariant } from './read-variant.js';
import type { VariantView } from './variant-view.js';

/** Mengubah harga dasar butuh permission tersendiri (di luar `variant:update`). */
const BASE_PRICE_PERMISSION = 'price:update';

@Injectable()
export class UpdateVariantUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly variants: VariantRepository,
        private readonly attributes: AttributeRepository,
        private readonly query: VariantQuery,
        private readonly media: MediaReader,
        private readonly tenant: CurrentTenant,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(
        productId: string,
        variantId: string,
        input: UpdateVariantInput,
    ): Promise<VariantView> {
        const product = await this.products.findById(productId);
        if (!product) throw new ProductNotFoundError();
        const variant = await this.variants.findById(variantId);
        if (variant?.productId !== productId) throw new VariantNotFoundError();

        if (
            variant.changesPrice(input) &&
            !this.tenant.hasPermission(BASE_PRICE_PERMISSION)
        ) {
            throw new PermissionDeniedError([BASE_PRICE_PERMISSION]);
        }

        const previousSku = variant.sku;
        variant.edit(input);
        if (input.sku !== undefined && input.sku !== previousSku) {
            const taken = await this.variants.takenSkus([input.sku], variantId);
            if (taken.length > 0) throw new VariantSkuTakenError(input.sku);
        }
        if (input.barcode) {
            const taken = await this.variants.takenBarcodes(
                [input.barcode],
                variantId,
            );
            if (taken.length > 0) throw new VariantBarcodeTakenError(input.barcode);
        }
        await this.media.assertReady([input.imageId]);

        const siblings = (await this.variants.findByProduct(productId)).filter(
            (v) => v.id !== variantId,
        );
        if (input.optionValueIds !== undefined) {
            const options = resolveOptions(
                product.attributeIds,
                input.optionValueIds,
                await this.attributes.findValueOwners(input.optionValueIds),
            );
            assertCombinationFree(
                options,
                new Set(siblings.map((v) => v.combinationKey)),
            );
            variant.replaceOptions(options);
        }

        product.assertStillPublishable([...siblings, variant]);
        await this.transactions.run(() => this.variants.save(variant));
        return readVariant(this.query, this.media, variantId);
    }
}
