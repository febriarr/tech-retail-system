import { describe, expect, it } from 'vitest';
import { VariantIsLastError } from '../variant/variant.errors.js';
import {
    ProductAttributesLockedError,
    ProductNotPublishableError,
} from './product.errors.js';
import { Product } from './product.js';

const make = (over: { requiresShipping?: boolean } = {}) =>
    Product.create({
        name: 'iPhone',
        slug: 'iphone',
        requiresShipping: over.requiresShipping ?? true,
        attributeIds: ['a1'],
        mediaIds: ['m1', 'm2'],
    });

const active = (sku: string, weightGrams = 100) => ({
    id: sku,
    sku,
    weightGrams,
    active: true,
});

function activate(product: Product): void {
    product.update({ status: 'active' }, [active('SKU-1')]);
}

describe('Product', () => {
    it('selalu lahir sebagai draft', () => {
        expect(make().status).toBe('draft');
    });

    it('slugBase memakai fallback "produk"', () => {
        expect(Product.slugBase('Galaxy S24 Ultra')).toBe('galaxy-s24-ultra');
        expect(Product.slugBase('!')).toBe('produk');
    });

    describe('terbit', () => {
        it('ditolak tanpa varian aktif dan produk tetap draft', () => {
            const product = make();
            expect(() => product.update({ status: 'active' }, [])).toThrow(
                ProductNotPublishableError,
            );
            expect(product.status).toBe('draft');
        });

        it('ditolak bila butuh kirim dan ada varian aktif tanpa berat', () => {
            const product = make();
            try {
                product.update({ status: 'active' }, [active('X', 0)]);
                expect.unreachable();
            } catch (error) {
                expect(error).toBeInstanceOf(ProductNotPublishableError);
                expect((error as ProductNotPublishableError).details).toEqual({
                    problems: ['Berat varian X belum diisi'],
                });
            }
        });

        it('lolos tanpa berat bila tidak butuh pengiriman', () => {
            const product = make({ requiresShipping: false });
            product.update({ status: 'active' }, [active('X', 0)]);
            expect(product.status).toBe('active');
        });

        it('mengubah requiresShipping saat active memeriksa ulang', () => {
            const product = make({ requiresShipping: false });
            product.update({ status: 'active' }, [active('X', 0)]);
            expect(() =>
                product.update({ requiresShipping: true }, [active('X', 0)]),
            ).toThrow(ProductNotPublishableError);
            expect(product.requiresShipping).toBe(false);
        });

        it('perubahan lain pada draft tidak memicu pemeriksaan', () => {
            const product = make();
            expect(product.needsPublishCheck({ name: 'Baru' })).toBe(false);
            product.update({ name: 'Baru' }, []);
            expect(product.name).toBe('Baru');
        });

        it('mengarsipkan tidak memicu pemeriksaan', () => {
            const product = make();
            activate(product);
            expect(product.needsPublishCheck({ status: 'archived' })).toBe(false);
        });
    });

    it('galeri: undefined = tidak berubah, array = menggantikan', () => {
        const product = make();
        product.update({ name: 'X' }, []);
        expect(product.mediaIds).toEqual(['m1', 'm2']);
        product.update({ mediaIds: ['m3'] }, []);
        expect(product.mediaIds).toEqual(['m3']);
        product.update({ mediaIds: [] }, []);
        expect(product.mediaIds).toEqual([]);
    });

    describe('menghapus varian', () => {
        it('menolak varian terakhir', () => {
            const product = make();
            expect(() =>
                product.assertCanRemoveVariant([active('A')], 'A'),
            ).toThrow(VariantIsLastError);
        });

        it('produk active tidak boleh kehilangan varian aktif terakhirnya', () => {
            const product = make();
            activate(product);
            const inactive = { id: 'B', sku: 'B', weightGrams: 10, active: false };
            expect(() =>
                product.assertCanRemoveVariant([active('A'), inactive], 'A'),
            ).toThrow(ProductNotPublishableError);
        });

        it('boleh bila masih ada varian aktif lain', () => {
            const product = make();
            activate(product);
            product.assertCanRemoveVariant([active('A'), active('B')], 'A');
        });

        it('draft boleh kehilangan varian aktif selama ada varian lain', () => {
            const product = make();
            const inactive = { id: 'B', sku: 'B', weightGrams: 10, active: false };
            product.assertCanRemoveVariant([active('A'), inactive], 'A');
        });
    });

    it('perubahan varian pada produk active harus tetap layak jual', () => {
        const product = make();
        activate(product);
        expect(() => product.assertStillPublishable([])).toThrow(
            ProductNotPublishableError,
        );
        product.assertStillPublishable([active('A')]);
    });

    it('atribut terkunci setelah produk punya varian', () => {
        const product = make();
        product.replaceAttributes(['a2'], 0);
        expect(product.attributeIds).toEqual(['a2']);
        expect(() => product.replaceAttributes(['a3'], 1)).toThrow(
            ProductAttributesLockedError,
        );
    });
});
