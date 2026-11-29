import type { Variant } from './variant.js';

/** Port persistensi aggregate `Variant` (varian + pilihan opsinya). */
export abstract class VariantRepository {
    abstract findById(id: string): Promise<Variant | null>;

    /** Seluruh varian produk, berurutan `position, createdAt, id`. */
    abstract findByProduct(productId: string): Promise<Variant[]>;

    /** Posisi untuk varian berikutnya: tertinggi + 1 (0 bila belum ada). */
    abstract nextPosition(productId: string): Promise<number>;

    /** SKU di `skus` yang sudah dipakai varian lain (kecuali `excludeVariantId`). */
    abstract takenSkus(
        skus: readonly string[],
        excludeVariantId?: string,
    ): Promise<string[]>;

    /** Barcode di `barcodes` yang sudah dipakai varian lain (kecuali `excludeVariantId`). */
    abstract takenBarcodes(
        barcodes: readonly string[],
        excludeVariantId?: string,
    ): Promise<string[]>;

    /**
     * Menyimpan varian baru beserta opsinya. Melempar `VariantSkuTakenError` / `VariantBarcodeTakenError`
     * bila SKU/barcode direbut request lain (balapan yang lolos pra-cek).
     */
    abstract add(variants: readonly Variant[]): Promise<void>;

    /** Menyimpan perubahan varian dan menyamakan opsinya. Melempar error unik yang sama dengan `add`. */
    abstract save(variant: Variant): Promise<void>;

    /** Melempar `VariantInUseError` bila varian dipakai tabel modul lain. */
    abstract delete(id: string): Promise<void>;
}
