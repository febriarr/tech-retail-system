import { describe, expect, it } from 'vitest';
import { slugify, uniqueSlug } from './slug.js';

describe('slugify', () => {
    it('membersihkan aksen, simbol, dan spasi', () => {
        expect(slugify('  Apple iPhone 15 Pro (256GB)! ', 'x')).toBe(
            'apple-iphone-15-pro-256gb',
        );
        expect(slugify('Café Éclair', 'x')).toBe('cafe-eclair');
    });
    it('memakai fallback bila hasil terlalu pendek', () => {
        expect(slugify('!!!', 'item')).toBe('item');
        expect(slugify('A', 'item')).toBe('item');
    });
    it('memotong panjang tanpa menyisakan "-" di ujung', () => {
        const slug = slugify(`${'a'.repeat(69)} bbbb`, 'x');
        expect(slug.length).toBeLessThanOrEqual(70);
        expect(slug.endsWith('-')).toBe(false);
    });
});

describe('uniqueSlug', () => {
    it('menambah akhiran angka sampai bebas', async () => {
        const taken = new Set(['kabel', 'kabel-2']);
        expect(
            await uniqueSlug('kabel', (s) => Promise.resolve(taken.has(s))),
        ).toBe('kabel-3');
        expect(await uniqueSlug('baru', () => Promise.resolve(false))).toBe(
            'baru',
        );
    });
});
