import { Injectable } from '@nestjs/common';
import type { SetVisibilityInput } from '../../../../../shared/index.js';
import { CurrentTenant } from '../../../../common/tenant/current-tenant.js';
import { OutletCatalogRepository } from '../../domain/outlet-catalog/outlet-catalog.repository.js';
import { CategoryQuery } from '../category/category.query.js';

/** Aksi massal: pilihan manual, hasil filter (termasuk sub-kategori), atau seluruh katalog. */
@Injectable()
export class SetOutletVisibilityUseCase {
    constructor(
        private readonly outlet: OutletCatalogRepository,
        private readonly categories: CategoryQuery,
        private readonly tenant: CurrentTenant,
    ) {}

    async execute(input: SetVisibilityInput): Promise<{ affected: number }> {
        const outletId = this.tenant.outletId;
        const ids = await this.resolveTargets(input.scope);
        const affected = input.hidden
            ? await this.outlet.hideProducts(outletId, ids)
            : await this.outlet.showProducts(outletId, ids);
        return { affected };
    }

    private async resolveTargets(
        scope: SetVisibilityInput['scope'],
    ): Promise<string[]> {
        switch (scope.type) {
            case 'products':
                return this.outlet.existingProductIds([
                    ...new Set(scope.productIds),
                ]);
            case 'all':
                return this.outlet.allProductIds();
            case 'filter':
                return this.outlet.productIdsMatching({
                    q: scope.q,
                    brandId: scope.brandId,
                    categoryIds: scope.categoryId
                        ? await this.categories.subtreeIds(scope.categoryId)
                        : undefined,
                });
        }
    }
}
