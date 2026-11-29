import { describe, expect, it } from 'vitest';
import { definePermissions } from './define-permissions.js';
import { collectPermissions } from './collect-permissions.js';

describe('definePermissions', () => {
    it('menolak kunci yang formatnya salah', () => {
        expect(() =>
            definePermissions('sales', { 'Sale-Create': 'x' }),
        ).toThrow();
        expect(() => definePermissions('sales', { sale: 'x' })).toThrow();
    });

    it('menolak grup "custom" (dicadangkan untuk frontend)', () => {
        expect(() => definePermissions('custom', { 'a:b': 'x' })).toThrow();
    });

    it('memberi grup pada tiap permission', () => {
        expect(definePermissions('sales', { 'sale:create': 'Buat' })).toEqual([
            { key: 'sale:create', description: 'Buat', group: 'sales' },
        ]);
    });
});

describe('collectPermissions', () => {
    it('menggabungkan deklarasi semua modul', () => {
        const all = collectPermissions([
            definePermissions('sales', { 'sale:create': 'x' }),
            definePermissions('stock', { 'stock:read': 'y' }),
        ]);
        expect(all.map((p) => p.key)).toEqual(['sale:create', 'stock:read']);
    });

    it('menolak kunci yang terdaftar ganda antar modul', () => {
        expect(() =>
            collectPermissions([
                definePermissions('sales', { 'sale:create': 'x' }),
                definePermissions('other', { 'sale:create': 'y' }),
            ]),
        ).toThrow(/ganda/);
    });
});
