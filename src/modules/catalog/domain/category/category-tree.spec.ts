import { describe, expect, it } from 'vitest';
import { subtreeIds, wouldCreateCycle } from './category-tree.js';

const nodes = [
    { id: 'a', parentId: null },
    { id: 'b', parentId: 'a' },
    { id: 'c', parentId: 'b' },
    { id: 'd', parentId: 'a' },
    { id: 'x', parentId: null },
];

describe('category-tree', () => {
    it('subtreeIds memuat diri sendiri dan semua keturunan', () => {
        expect(subtreeIds(nodes, 'a').sort()).toEqual(['a', 'b', 'c', 'd']);
        expect(subtreeIds(nodes, 'b').sort()).toEqual(['b', 'c']);
        expect(subtreeIds(nodes, 'x')).toEqual(['x']);
    });
    it('mendeteksi lingkaran saat memindahkan ke diri sendiri atau turunan', () => {
        expect(wouldCreateCycle(nodes, 'a', 'a')).toBe(true);
        expect(wouldCreateCycle(nodes, 'a', 'c')).toBe(true);
        expect(wouldCreateCycle(nodes, 'b', 'd')).toBe(false);
        expect(wouldCreateCycle(nodes, 'c', 'x')).toBe(false);
    });
});
