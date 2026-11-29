import { describe, expect, it } from 'vitest';
import { VariantDimensionsIncompleteError } from './variant.errors.js';
import { Variant } from './variant.js';

const base = {
    productId: 'p1',
    sku: 'SKU-1',
    price: 1000,
    weightGrams: 100,
    position: 0,
    options: [],
};

describe('Variant', () => {
    it('bawaan: aktif, tanpa barcode/dimensi/gambar', () => {
        const v = Variant.create(base);
        expect(v.active).toBe(true);
        expect(v.barcode).toBeNull();
        expect(v.lengthCm).toBeNull();
        expect(v.imageId).toBeNull();
    });

    describe('dimensi', () => {
        it('boleh kosong semua atau terisi semua', () => {
            Variant.create(base);
            Variant.create({ ...base, lengthCm: 1, widthCm: 2, heightCm: 3 });
        });

        it.each([
            { lengthCm: 1 },
            { lengthCm: 1, widthCm: 2 },
            { widthCm: 2, heightCm: 3 },
        ])('menolak sebagian terisi %j', (partial) => {
            expect(() => Variant.create({ ...base, ...partial })).toThrow(
                VariantDimensionsIncompleteError,
            );
        });

        it('edit menggabungkan dimensi dengan nilai sekarang', () => {
            const v = Variant.create({
                ...base,
                lengthCm: 1,
                widthCm: 2,
                heightCm: 3,
            });
            v.edit({ lengthCm: 10 });
            expect(v.lengthCm).toBe(10);
            expect(v.widthCm).toBe(2);
        });

        it('edit menolak hasil gabungan yang tidak lengkap dan tidak mengubah apa pun', () => {
            const v = Variant.create({
                ...base,
                lengthCm: 1,
                widthCm: 2,
                heightCm: 3,
            });
            expect(() => v.edit({ lengthCm: null, price: 5 })).toThrow(
                VariantDimensionsIncompleteError,
            );
            expect(v.lengthCm).toBe(1);
            expect(v.price).toBe(1000);
        });

        it('edit boleh mengosongkan ketiganya sekaligus', () => {
            const v = Variant.create({
                ...base,
                lengthCm: 1,
                widthCm: 2,
                heightCm: 3,
            });
            v.edit({ lengthCm: null, widthCm: null, heightCm: null });
            expect(v.heightCm).toBeNull();
        });
    });

    it('changesPrice hanya true bila harga dikirim dan berbeda', () => {
        const v = Variant.create(base);
        expect(v.changesPrice({})).toBe(false);
        expect(v.changesPrice({ price: 1000 })).toBe(false);
        expect(v.changesPrice({ price: 2000 })).toBe(true);
    });

    it('edit hanya mengubah field yang dikirim', () => {
        const v = Variant.create({ ...base, barcode: 'B1', imageId: 'img' });
        v.edit({ active: false });
        expect(v.active).toBe(false);
        expect(v.barcode).toBe('B1');
        v.edit({ barcode: null, imageId: null });
        expect(v.barcode).toBeNull();
        expect(v.imageId).toBeNull();
    });

    it('combinationKey tidak bergantung pada urutan opsi', () => {
        const a = Variant.create({
            ...base,
            options: [
                { attributeId: 'a1', valueId: 'v2' },
                { attributeId: 'a2', valueId: 'v1' },
            ],
        });
        const b = Variant.create({
            ...base,
            options: [
                { attributeId: 'a2', valueId: 'v1' },
                { attributeId: 'a1', valueId: 'v2' },
            ],
        });
        expect(a.combinationKey).toBe(b.combinationKey);
    });
});
