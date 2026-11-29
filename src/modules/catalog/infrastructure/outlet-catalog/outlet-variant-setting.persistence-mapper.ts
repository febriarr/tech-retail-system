import { OutletVariantSetting } from '../../domain/outlet-catalog/outlet-variant-setting.js';
import type { variantOutlet } from './outlet-catalog.schema.js';

export type VariantOutletRow = typeof variantOutlet.$inferSelect;

export const OutletVariantSettingPersistenceMapper = {
    toDomain(row: VariantOutletRow): OutletVariantSetting {
        return OutletVariantSetting.restore({
            variantId: row.variantId,
            outletId: row.outletId,
            priceOverride: row.priceOverride,
            hidden: row.hidden,
        });
    },

    toRow(entity: OutletVariantSetting): VariantOutletRow {
        return {
            variantId: entity.variantId,
            outletId: entity.outletId,
            priceOverride: entity.priceOverride,
            hidden: entity.hidden,
        };
    },
};
