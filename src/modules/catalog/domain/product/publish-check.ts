/** Data varian yang relevan untuk pemeriksaan terbit. */
export interface VariantFacts {
    sku: string;
    weightGrams: number;
    active: boolean;
}

/**
 * Syarat produk boleh berstatus `active`. Mengembalikan daftar masalah (kosong = boleh):
 *  - minimal satu varian aktif;
 *  - bila butuh pengiriman, setiap varian aktif harus punya berat (dasar tarif kurir).
 */
export function publishProblems(
    requiresShipping: boolean,
    variants: readonly VariantFacts[],
): string[] {
    const active = variants.filter((v) => v.active);
    if (active.length === 0) return ['Belum ada varian aktif'];
    if (!requiresShipping) return [];
    return active
        .filter((v) => v.weightGrams <= 0)
        .map((v) => `Berat varian ${v.sku} belum diisi`);
}
