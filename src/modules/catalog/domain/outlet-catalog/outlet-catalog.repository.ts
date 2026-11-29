import type { ProductFilter } from '../product/product-filter.js';
import type { OutletVariantSetting } from './outlet-variant-setting.js';

/** Port persistensi pengecualian katalog per outlet (harga khusus varian, produk tersembunyi). */
export abstract class OutletCatalogRepository {
    /**
     * Pengecualian varian di outlet itu, atau `null` bila bawaan. Mengunci barisnya (bila ada) sampai
     * transaksi berakhir; dipanggil di dalam `TransactionManager.run`.
     */
    abstract findVariantSettingForUpdate(
        outletId: string,
        variantId: string,
    ): Promise<OutletVariantSetting | null>;

    /** Pengaturan bawaan (`isDefault`) menghapus barisnya; selain itu di-upsert. */
    abstract saveVariantSetting(setting: OutletVariantSetting): Promise<void>;

    /** Seluruh id produk, apa pun statusnya (draf yang terbit kemudian tetap mengikuti keputusan outlet). */
    abstract allProductIds(): Promise<string[]>;

    abstract existingProductIds(ids: readonly string[]): Promise<string[]>;

    /** Id produk yang cocok dengan filter (tanpa pembatasan status kecuali filter memintanya). */
    abstract productIdsMatching(filter: ProductFilter): Promise<string[]>;

    /** Mengembalikan jumlah produk yang BENAR-BENAR berubah (yang sudah tersembunyi tidak dihitung). */
    abstract hideProducts(
        outletId: string,
        productIds: readonly string[],
    ): Promise<number>;

    abstract showProducts(
        outletId: string,
        productIds: readonly string[],
    ): Promise<number>;
}
