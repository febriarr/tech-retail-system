import { describe, expect, it } from 'vitest';
import { paginationMetadata } from './pagination-metadata.js';

describe('paginationMetadata', () => {
    it('menghitung totalPages (minimal 1)', () => {
        expect(
            paginationMetadata({ page: 1, perPage: 20, total: 0 }).totalPages,
        ).toBe(1);
        expect(
            paginationMetadata({ page: 1, perPage: 20, total: 41 }).totalPages,
        ).toBe(3);
    });
});
