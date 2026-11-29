import { Injectable } from '@nestjs/common';
import type { SetOutletVariantInput } from '../../../../../shared/index.js';
import { CurrentTenant } from '../../../../common/tenant/current-tenant.js';
import { TransactionManager } from '../../../transaction/index.js';
import { OutletCatalogRepository } from '../../domain/outlet-catalog/outlet-catalog.repository.js';
import { OutletVariantSetting } from '../../domain/outlet-catalog/outlet-variant-setting.js';
import { VariantNotFoundError } from '../../domain/variant/variant.errors.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';
import { PermissionDeniedError } from '../permission-denied.error.js';

/**
 * Harga khusus dan/atau sembunyikan satu varian di outlet aktif. Memerlukan `price:override` untuk mengubah
 * harga dan `visibility:update` untuk menyembunyikan/menampilkan.
 */
@Injectable()
export class SetOutletVariantUseCase {
    constructor(
        private readonly outlet: OutletCatalogRepository,
        private readonly variants: VariantRepository,
        private readonly tenant: CurrentTenant,
        private readonly transactions: TransactionManager,
    ) {}

    async execute(
        variantId: string,
        input: SetOutletVariantInput,
    ): Promise<void> {
        if (input.priceOverride !== undefined) this.require('price:override');
        if (input.hidden !== undefined) this.require('visibility:update');
        if (!(await this.variants.findById(variantId)))
            throw new VariantNotFoundError();

        const outletId = this.tenant.outletId;
        await this.transactions.run(async () => {
            const setting =
                (await this.outlet.findVariantSettingForUpdate(
                    outletId,
                    variantId,
                )) ?? OutletVariantSetting.defaultFor(variantId, outletId);
            setting.apply(input);
            await this.outlet.saveVariantSetting(setting);
        });
    }

    private require(key: string): void {
        if (!this.tenant.hasPermission(key)) throw new PermissionDeniedError([key]);
    }
}
