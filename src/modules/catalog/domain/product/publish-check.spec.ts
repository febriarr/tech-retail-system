import { describe, expect, it } from 'vitest';
import { publishProblems } from './publish-check.js';

describe('publishProblems', () => {
    it('perlu minimal satu varian aktif', () => {
        expect(publishProblems(true, [])).toEqual(['Belum ada varian aktif']);
        expect(
            publishProblems(true, [
                { sku: 'A', weightGrams: 100, active: false },
            ]),
        ).toEqual(['Belum ada varian aktif']);
    });
    it('barang kirim wajib berat pada varian aktif saja', () => {
        const variants = [
            { sku: 'A', weightGrams: 0, active: true },
            { sku: 'B', weightGrams: 0, active: false },
            { sku: 'C', weightGrams: 250, active: true },
        ];
        expect(publishProblems(true, variants)).toEqual([
            'Berat varian A belum diisi',
        ]);
    });
    it('barang tak berwujud tidak butuh berat', () => {
        expect(
            publishProblems(false, [
                { sku: 'A', weightGrams: 0, active: true },
            ]),
        ).toEqual([]);
    });
});
