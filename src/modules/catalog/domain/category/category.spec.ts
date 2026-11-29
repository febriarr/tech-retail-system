import { describe, expect, it } from 'vitest';
import { Category } from './category.js';
import { CategoryCycleError } from './category.errors.js';

const make = (name: string, parentId: string | null = null) =>
    Category.create({ name, slug: name.toLowerCase(), parentId });

describe('Category', () => {
    it('lahir dengan posisi 0 dan tanpa induk/gambar bila tidak diisi', () => {
        const c = Category.create({ name: 'HP', slug: 'hp' });
        expect(c.parentId).toBeNull();
        expect(c.imageId).toBeNull();
        expect(c.position).toBe(0);
    });

    it('slugBase memakai fallback "kategori" untuk nama tanpa huruf/angka', () => {
        expect(Category.slugBase('Aksesoris HP')).toBe('aksesoris-hp');
        expect(Category.slugBase('!!')).toBe('kategori');
    });

    it('slug tidak berubah saat nama diganti', () => {
        const c = make('Lama');
        c.edit({ name: 'Baru' });
        expect(c.name).toBe('Baru');
        expect(c.slug).toBe('lama');
    });

    it('edit hanya mengubah field yang dikirim', () => {
        const c = Category.create({
            name: 'A',
            slug: 'a',
            imageId: 'img',
            position: 3,
        });
        c.edit({ position: 5 });
        expect(c.position).toBe(5);
        expect(c.imageId).toBe('img');
        c.edit({ imageId: null });
        expect(c.imageId).toBeNull();
    });

    it('menolak dipindah ke bawah dirinya sendiri', () => {
        const a = make('a');
        expect(() => a.moveTo(a.id, [a])).toThrow(CategoryCycleError);
    });

    it('menolak dipindah ke bawah turunannya', () => {
        const a = make('a');
        const b = make('b', a.id);
        const c = make('c', b.id);
        expect(() => a.moveTo(c.id, [a, b, c])).toThrow(CategoryCycleError);
    });

    it('boleh dipindah ke kategori lain atau ke akar', () => {
        const a = make('a');
        const b = make('b');
        a.moveTo(b.id, [a, b]);
        expect(a.parentId).toBe(b.id);
        a.moveTo(null, [a, b]);
        expect(a.parentId).toBeNull();
    });
});
