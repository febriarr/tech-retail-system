import { Injectable } from '@nestjs/common';
import type { ListProductsQuery } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { CategoryQuery } from '../category/category.query.js';
import { ProductQuery } from './product.query.js';
import {
    toProductListItemView,
    type ProductListItemView,
} from './product-view.js';

@Injectable()
export class ListProductsUseCase {
    constructor(
        private readonly products: ProductQuery,
        private readonly categories: CategoryQuery,
        private readonly media: MediaReader,
    ) {}

    async execute(
        query: ListProductsQuery,
    ): Promise<{ items: ProductListItemView[]; total: number }> {
        const categoryIds = query.categoryId
            ? await this.categories.subtreeIds(query.categoryId)
            : undefined;
        const { items, total } = await this.products.list(
            {
                q: query.q,
                categoryIds,
                brandId: query.brandId,
                status: query.status,
            },
            { limit: query.perPage, offset: (query.page - 1) * query.perPage },
        );
        const images = await this.media.findByIds(
            items.map((i) => i.coverMediaId),
        );
        return {
            items: items.map((i) => toProductListItemView(i, images)),
            total,
        };
    }
}
