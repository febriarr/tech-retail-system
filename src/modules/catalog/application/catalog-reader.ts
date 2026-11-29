import { Injectable } from '@nestjs/common';
import { OutletCatalogQuery } from './outlet-catalog/outlet-catalog.query.js';
import { VariantQuery } from './variant/variant.query.js';
import { optionLabel } from './variant/variant-view.js';

/** Varian yang boleh dijual di sebuah outlet, dengan harga akhir dan data pengiriman. */
export interface SellableVariant {
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    /** Mis. "Hitam / 256GB"; kosong untuk produk tanpa atribut. */
    label: string;
    /** Harga akhir di outlet: override outlet, atau harga dasar. */
    price: number;
    basePrice: number;
    /** Bahan tarif kurir. Berat volumetrik = p x l x t / 6000 bila dimensi terisi. */
    weightGrams: number;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    requiresShipping: boolean;
}

/**
 * API baca katalog untuk modul lain (penjualan, keranjang, POS, storefront).
 * `outletId` eksplisit: pelanggan storefront memilih outlet sebagai data, bukan lewat konteks tenant.
 */
@Injectable()
export class CatalogReader {
    constructor(
        private readonly outlet: OutletCatalogQuery,
        private readonly variants: VariantQuery,
    ) {}

    /**
     * Hanya varian yang BENAR-BENAR bisa dijual di outlet itu (produk & varian aktif, tidak disembunyikan).
     * Id yang tidak ada / tidak dijual tidak muncul di hasil: pemanggil wajib menolak barisnya.
     */
    async findSellable(
        outletId: string,
        variantIds: readonly string[],
    ): Promise<Map<string, SellableVariant>> {
        const rows = await this.outlet.findSellable(outletId, [
            ...new Set(variantIds),
        ]);
        const options = await this.variants.optionsOf(
            rows.map((r) => r.variantId),
        );
        return new Map(
            rows.map((row) => [
                row.variantId,
                {
                    ...row,
                    label: optionLabel(
                        options.filter((o) => o.variantId === row.variantId),
                    ),
                },
            ]),
        );
    }
}
