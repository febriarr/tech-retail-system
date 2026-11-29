import { Injectable } from '@nestjs/common';
import type { ListOutletProductsQuery } from '../../../../../shared/index.js';
import { CurrentTenant } from '../../../../common/tenant/current-tenant.js';
import { MediaReader } from '../../../media/index.js';
import { CategoryQuery } from '../category/category.query.js';
import { OutletCatalogQuery } from './outlet-catalog.query.js';
import {
    toOutletProductView,
    type OutletProductView,
} from './outlet-catalog-view.js';

/** Produk aktif beserta status/harga khusus di OUTLET AKTIF (dibaca dari konteks tenant, bukan input). */
@Injectable()
export class ListOutletProductsUseCase {
    constructor(
        private readonly outlet: OutletCatalogQuery,
        private readonly categories: CategoryQuery,
        private readonly media: MediaReader,
        private readonly tenant: CurrentTenant,
    ) {}

    async execute(
        query: ListOutletProductsQuery,
    ): Promise<{ items: OutletProductView[]; total: number }> {
        const categoryIds = query.categoryId
            ? await this.categories.subtreeIds(query.categoryId)
            : undefined;
        const { items, total } = await this.outlet.listProducts(
            this.tenant.outletId,
            { q: query.q, categoryIds, brandId: query.brandId },
            { visibility: query.visibility, overridden: query.overridden },
            { limit: query.perPage, offset: (query.page - 1) * query.perPage },
        );
        const images = await this.media.findByIds(
            items.map((i) => i.coverMediaId),
        );
        return {
            items: items.map((i) => toOutletProductView(i, images)),
            total,
        };
    }
}
