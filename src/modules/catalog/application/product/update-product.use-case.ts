import { Injectable } from '@nestjs/common';
import type { UpdateProductInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { BrandRepository } from '../../domain/brand/brand.repository.js';
import { CategoryRepository } from '../../domain/category/category.repository.js';
import { ProductNotFoundError } from '../../domain/product/product.errors.js';
import { ProductRepository } from '../../domain/product/product.repository.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';
import { assertProductReferences } from './assert-references.js';
import { ProductQuery } from './product.query.js';
import { readProduct, type ProductView } from './product-view.js';

@Injectable()
export class UpdateProductUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly variants: VariantRepository,
        private readonly categories: CategoryRepository,
        private readonly brands: BrandRepository,
        private readonly query: ProductQuery,
        private readonly media: MediaReader,
    ) {}

    /** Termasuk menerbitkan (`status: active`) dan mengarsipkan (`status: archived`). */
    async execute(id: string, input: UpdateProductInput): Promise<ProductView> {
        const product = await this.products.findById(id);
        if (!product) throw new ProductNotFoundError();
        await assertProductReferences(this.categories, this.brands, input);
        await this.media.assertReady(input.mediaIds ?? []);

        // varian hanya dimuat bila perubahan ini memicu pemeriksaan terbit
        const variants = product.needsPublishCheck(input)
            ? await this.variants.findByProduct(id)
            : [];
        product.update(input, variants);
        await this.products.save(product);
        return readProduct(this.query, this.media, id);
    }
}
