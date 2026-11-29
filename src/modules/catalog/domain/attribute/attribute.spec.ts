import { describe, expect, it } from 'vitest';
import { Attribute } from './attribute.js';
import {
    AttributeValueExistsError,
    AttributeValueNotFoundError,
} from './attribute.errors.js';

describe('Attribute', () => {
    it('nilai awal diberi posisi berurutan dari 0', () => {
        const attribute = Attribute.create({
            name: 'Warna',
            values: ['Hitam', 'Putih', 'Biru'],
        });
        expect(attribute.values.map((v) => [v.value, v.position])).toEqual([
            ['Hitam', 0],
            ['Putih', 1],
            ['Biru', 2],
        ]);
    });

    it('menolak nilai kembar saat dibuat', () => {
        expect(() =>
            Attribute.create({ name: 'Warna', values: ['Hitam', 'Hitam'] }),
        ).toThrow(AttributeValueExistsError);
    });

    it('nilai baru diletakkan setelah posisi tertinggi', () => {
        const attribute = Attribute.create({
            name: 'Warna',
            values: ['A', 'B'],
        });
        expect(attribute.addValue('C').position).toBe(2);
        const empty = Attribute.create({ name: 'Kosong', values: [] });
        expect(empty.addValue('X').position).toBe(0);
    });

    it('menolak menambah nilai yang sudah ada', () => {
        const attribute = Attribute.create({ name: 'Warna', values: ['A'] });
        expect(() => attribute.addValue('A')).toThrow(AttributeValueExistsError);
    });

    it('mengganti nama nilai: boleh tetap sama, ditolak bila sama dengan nilai lain', () => {
        const attribute = Attribute.create({
            name: 'Warna',
            values: ['A', 'B'],
        });
        const [a, b] = attribute.values;
        expect(a && b).toBeTruthy();
        attribute.renameValue(a!.id, 'A');
        expect(() => attribute.renameValue(a!.id, 'B')).toThrow(
            AttributeValueExistsError,
        );
        attribute.renameValue(b!.id, 'C');
        expect(attribute.values[1]?.value).toBe('C');
    });

    it('menolak mengubah/menghapus nilai yang bukan miliknya', () => {
        const attribute = Attribute.create({ name: 'Warna', values: ['A'] });
        expect(() => attribute.renameValue('x', 'B')).toThrow(
            AttributeValueNotFoundError,
        );
        expect(() => attribute.removeValue('x')).toThrow(
            AttributeValueNotFoundError,
        );
    });

    it('menghapus nilai', () => {
        const attribute = Attribute.create({ name: 'Warna', values: ['A', 'B'] });
        attribute.removeValue(attribute.values[0]!.id);
        expect(attribute.values.map((v) => v.value)).toEqual(['B']);
    });
});
