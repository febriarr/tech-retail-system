import { describe, expect, it } from 'vitest';
import { slugify } from './outlet-slug.js';

describe('slugify', () => {
    it('membentuk slug aman', () => {
        expect(slugify('Toko Pusat Banyuwangi!')).toBe('toko-pusat-banyuwangi');
        expect(slugify('  Café  Éclair ')).toBe('cafe-eclair');
        expect(slugify('!!')).toBe('outlet');
    });
});
