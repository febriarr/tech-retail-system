import { Injectable } from '@nestjs/common';
import type { CreateProductInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { TransactionManager } from '../../../transaction/index.js';
import { AttributeNotFoundError } from '../../domain/attribute/attribute.errors.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import { BrandRepository } from '../../domain/brand/brand.repository.js';
import { CategoryRepository } from '../../domain/category/category.repository.js';
import { ProductSlugTakenError } from '../../domain/product/product.errors.js';
import { Product } from '../../domain/product/product.js';
import { ProductRepository } from '../../domain/product/product.repository.js';
import { uniqueSlug } from '../../domain/slug.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';
import { createVariants } from '../../domain/variant/variant-factory.js';
import { assertVariantsFree } from '../variant/assert-variants-free.js';
import { assertProductReferences } from './assert-references.js';
import { ProductQuery } from './product.query.js';
import { readProduct, type ProductView } from './product-view.js';

@Injectable()
export class CreateProductUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly variants: VariantRepository,
        private readonly categories: CategoryRepository,
        private readonly brands: BrandRepository,
        private readonly attributes: AttributeRepository,
        private readonly query: ProductQuery,
        private readonly media: MediaReader,
        private readonly transactions: TransactionManager,
    ) {}

    /** Produk selalu lahir sebagai `draft`, lengkap dengan varian awalnya, dalam satu transaksi. */
    async execute(input: CreateProductInput): Promise<ProductView> {
        await assertProductReferences(this.categories, this.brands, input);
        const found = await this.attributes.findByIds(input.attributeIds);
        if (found.length !== input.attributeIds.length)
            throw new AttributeNotFoundError();
        await this.media.assertReady(input.mediaIds);

        const product = Product.create({
            ...input,
            slug: await this.resolveSlug(input.name, input.slug),
        });
        const variants = createVariants(
            {
                productId: product.id,
                attributeIds: input.attributeIds,
                attributeOfValue: await this.attributes.findValueOwners(
                    input.variants.flatMap((v) => v.optionValueIds),
                ),
                existingCombinations: new Set(),
                startPosition: 0,
            },
            input.variants,
        );
        await assertVariantsFree(this.variants, variants);
        await this.media.assertReady(input.variants.map((v) => v.imageId));

        await this.transactions.run(async () => {
            await this.products.add(product);
            await this.variants.add(variants);
        });
        return readProduct(this.query, this.media, product.id);
    }

    /** Slug eksplisit harus bebas (409 bila bentrok); slug otomatis diberi akhiran angka bila perlu. */
    private async resolveSlug(
        name: string,
        explicit: string | undefined,
    ): Promise<string> {
        if (explicit !== undefined) {
            if (await this.products.slugExists(explicit))
                throw new ProductSlugTakenError(explicit);
            return explicit;
        }
        return uniqueSlug(Product.slugBase(name), (s) =>
            this.products.slugExists(s),
        );
    }
}
