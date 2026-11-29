import { describe, expect, it } from 'vitest';
import {
    VariantBarcodeTakenError,
    VariantDimensionsIncompleteError,
    VariantOptionsInvalidError,
    VariantSkuTakenError,
} from './variant.errors.js';
import { createVariants, resolveOptions } from './variant-factory.js';

const owners = new Map([
    ['hitam', 'warna'],
    ['putih', 'warna'],
    ['128', 'kapasitas'],
    ['256', 'kapasitas'],
]);

const ctx = (over: Partial<Parameters<typeof createVariants>[0]> = {}) => ({
    productId: 'p1',
    attributeIds: ['warna', 'kapasitas'],
    attributeOfValue: owners,
    existingCombinations: new Set<string>(),
    startPosition: 0,
    ...over,
});

const data = (sku: string, optionValueIds: string[], extra = {}) => ({
    sku,
    price: 1000,
    weightGrams: 100,
    optionValueIds,
    ...extra,
});

function reasonOf(fn: () => unknown): unknown {
    try {
        fn();
    } catch (error) {
        if (error instanceof VariantOptionsInvalidError)
            return error.details?.reason;
        throw error;
    }
    return undefined;
}

describe('resolveOptions', () => {
    it('mengembalikan opsi berurutan sesuai atribut produk', () => {
        expect(
            resolveOptions(['warna', 'kapasitas'], ['256', 'hitam'], owners),
        ).toEqual([
            { attributeId: 'warna', valueId: 'hitam' },
            { attributeId: 'kapasitas', valueId: '256' },
        ]);
    });

    it('melempar alasan yang sesuai', () => {
        expect(reasonOf(() => resolveOptions(['warna'], [], owners))).toBe(
            'missing',
        );
        expect(reasonOf(() => resolveOptions(['warna'], ['zzz'], owners))).toBe(
            'unknown-value',
        );
        expect(
            reasonOf(() => resolveOptions(['warna'], ['hitam', 'putih'], owners)),
        ).toBe('duplicate-attribute');
    });
});

describe('createVariants', () => {
    it('memberi posisi mulai dari startPosition dan id unik', () => {
        const result = createVariants(ctx({ startPosition: 3 }), [
            data('A', ['hitam', '128']),
            data('B', ['putih', '128']),
        ]);
        expect(result.map((v) => v.position)).toEqual([3, 4]);
        expect(new Set(result.map((v) => v.id)).size).toBe(2);
        expect(result[0]?.productId).toBe('p1');
    });

    it('produk tanpa atribut: satu varian tanpa opsi', () => {
        const result = createVariants(ctx({ attributeIds: [] }), [data('A', [])]);
        expect(result[0]?.options).toEqual([]);
    });

    it('produk tanpa atribut: varian kedua dianggap kombinasi kembar', () => {
        expect(
            reasonOf(() =>
                createVariants(ctx({ attributeIds: [] }), [
                    data('A', []),
                    data('B', []),
                ]),
            ),
        ).toBe('duplicate-combination');
    });

    it('menolak SKU kembar dalam batch', () => {
        expect(() =>
            createVariants(ctx(), [
                data('A', ['hitam', '128']),
                data('A', ['putih', '128']),
            ]),
        ).toThrow(VariantSkuTakenError);
    });

    it('menolak barcode kembar dalam batch; barcode kosong tidak dihitung', () => {
        expect(() =>
            createVariants(ctx(), [
                data('A', ['hitam', '128'], { barcode: 'X' }),
                data('B', ['putih', '128'], { barcode: 'X' }),
            ]),
        ).toThrow(VariantBarcodeTakenError);
        createVariants(ctx(), [
            data('A', ['hitam', '128'], { barcode: null }),
            data('B', ['putih', '128'], { barcode: null }),
        ]);
    });

    it('menolak kombinasi kembar dalam batch dan terhadap yang sudah ada', () => {
        expect(
            reasonOf(() =>
                createVariants(ctx(), [
                    data('A', ['hitam', '128']),
                    data('B', ['128', 'hitam']),
                ]),
            ),
        ).toBe('duplicate-combination');
        expect(
            reasonOf(() =>
                createVariants(
                    ctx({ existingCombinations: new Set(['128|hitam']) }),
                    [data('A', ['hitam', '128'])],
                ),
            ),
        ).toBe('duplicate-combination');
    });

    it('memeriksa dimensi seluruh batch lebih dulu', () => {
        expect(() =>
            createVariants(ctx(), [
                data('A', ['hitam', '128']),
                data('A', ['putih', '128'], { lengthCm: 5 }),
            ]),
        ).toThrow(VariantDimensionsIncompleteError);
    });
});
