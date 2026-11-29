import { describe, expect, it } from 'vitest';
import { OutletVariantSetting } from './outlet-variant-setting.js';

const fresh = () => OutletVariantSetting.defaultFor('v1', 'o1');

describe('OutletVariantSetting', () => {
    it('bawaan: tanpa override dan tidak tersembunyi', () => {
        const s = fresh();
        expect(s.priceOverride).toBeNull();
        expect(s.hidden).toBe(false);
        expect(s.isDefault).toBe(true);
    });

    it('override harga atau sembunyi menjadikannya pengecualian', () => {
        const a = fresh();
        a.apply({ priceOverride: 500 });
        expect(a.isDefault).toBe(false);
        const b = fresh();
        b.apply({ hidden: true });
        expect(b.isDefault).toBe(false);
    });

    it('field yang tidak dikirim tidak berubah', () => {
        const s = fresh();
        s.apply({ priceOverride: 500, hidden: true });
        s.apply({ hidden: false });
        expect(s.priceOverride).toBe(500);
        expect(s.hidden).toBe(false);
    });

    it('kembali ke bawaan hanya bila override null DAN tidak tersembunyi', () => {
        const s = fresh();
        s.apply({ priceOverride: 500, hidden: true });
        s.apply({ priceOverride: null });
        expect(s.isDefault).toBe(false);
        s.apply({ hidden: false });
        expect(s.isDefault).toBe(true);
    });

    it('override 0 adalah harga khusus yang sah (bukan bawaan)', () => {
        const s = fresh();
        s.apply({ priceOverride: 0 });
        expect(s.isDefault).toBe(false);
    });
});
