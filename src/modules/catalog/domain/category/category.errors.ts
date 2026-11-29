import { DomainError } from '../../../../common/domain/domain-error.js';

export class CategoryNotFoundError extends DomainError {
    constructor() {
        super(
            'CATEGORY_NOT_FOUND',
            'Kategory tidak ditemukan',
            'not_found',
        );
    }
}

/** Memindahkan kategori ke dalam dirinya sendiri atau turunannya. */
export class CategoryCycleError extends DomainError {
    constructor() {
        super(
            'CATEGORY_CYCLE',
            'Kategori tidak bisa dipindah ke dalam dirinya sendiri atau sub-kategorinya',
            'invalid',
        );
    }
}

export class CategoryInUseError extends DomainError {
    constructor() {
        super(
            'CATEGORY_IN_USE',
            'Kategori masih punya sub-kategory atau produk',
            'conflict',
        );
    }
}
