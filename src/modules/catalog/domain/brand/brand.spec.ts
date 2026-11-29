import { describe, expect, it } from 'vitest';
import { Brand } from './brand.js';

describe('Brand', () => {
    it('slug diturunkan dari nama dengan fallback "brand"', () => {
        expect(Brand.create({ name: 'Apple Inc' }).slug).toBe('apple-inc');
        expect(Brand.create({ name: '!!' }).slug).toBe('brand');
    });

    it('mengganti nama menghitung ulang slug', () => {
        const brand = Brand.create({ name: 'Lama' });
        brand.edit({ name: 'Nama Baru' });
        expect(brand.slug).toBe('nama-baru');
    });

    it('mengganti logo saja tidak mengubah nama/slug', () => {
        const brand = Brand.create({ name: 'Acme' });
        brand.edit({ logoId: 'logo-1' });
        expect(brand.logoId).toBe('logo-1');
        expect(brand.slug).toBe('acme');
    });

    it('willChangeSlug membandingkan slug hasil nama baru dengan slug sekarang', () => {
        const brand = Brand.create({ name: 'Acme' });
        expect(brand.willChangeSlug('ACME')).toBe(false);
        expect(brand.willChangeSlug('Acme Corp')).toBe(true);
    });
});
