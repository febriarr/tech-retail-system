import { describe, expect, it } from 'vitest';
import { combinationKey, matchOptions } from './variant-options.js';

const attributeOfValue = new Map([
    ['hitam', 'warna'],
    ['putih', 'warna'],
    ['256', 'kapasitas'],
    ['512', 'kapasitas'],
    ['m', 'ukuran'],
]);
const attrs = ['warna', 'kapasitas'];

describe('matchOptions', () => {
    it('mencocokkan satu nilai per atribut dan mengurutkan sesuai atribut produk', () => {
        expect(matchOptions(attrs, ['256', 'hitam'], attributeOfValue)).toEqual(
            {
                ok: true,
                options: [
                    { attributeId: 'warna', valueId: 'hitam' },
                    { attributeId: 'kapasitas', valueId: '256' },
                ],
            },
        );
    });
    it('menolak atribut yang kurang', () => {
        expect(matchOptions(attrs, ['hitam'], attributeOfValue)).toEqual({
            ok: false,
            reason: 'missing',
        });
    });
    it('menolak dua nilai dari atribut yang sama', () => {
        expect(
            matchOptions(attrs, ['hitam', 'putih', '256'], attributeOfValue),
        ).toEqual({
            ok: false,
            reason: 'duplicate-attribute',
        });
    });
    it('menolak nilai tak dikenal atau dari atribut di luar produk', () => {
        expect(matchOptions(attrs, ['hitam', 'm'], attributeOfValue)).toEqual({
            ok: false,
            reason: 'unknown-value',
        });
        expect(matchOptions(attrs, ['hitam', 'nol'], attributeOfValue)).toEqual(
            { ok: false, reason: 'unknown-value' },
        );
    });
    it('produk tanpa atribut: tanpa opsi valid, dengan opsi ditolak', () => {
        expect(matchOptions([], [], attributeOfValue)).toEqual({
            ok: true,
            options: [],
        });
        expect(matchOptions([], ['hitam'], attributeOfValue)).toEqual({
            ok: false,
            reason: 'unknown-value',
        });
    });
});

describe('combinationKey', () => {
    it('tidak bergantung urutan, dan kosong untuk tanpa opsi', () => {
        expect(combinationKey(['b', 'a'])).toBe(combinationKey(['a', 'b']));
        expect(combinationKey([])).toBe('');
    });
});
