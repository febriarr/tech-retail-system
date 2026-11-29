import type { PaginationMetadata } from '../../../shared/index.js';

export function paginationMetadata(input: {
    page: number;
    perPage: number;
    total: number;
}): PaginationMetadata {
    return {
        ...input,
        totalPages: Math.max(1, Math.ceil(input.total / input.perPage)),
    };
}
