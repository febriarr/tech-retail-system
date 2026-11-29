import { DomainError } from '../../../../common/domain/domain-error.js';

export class ProductNotFoundError extends DomainError {
    constructor() {
        super('PRODUCT_NOT_FOUND', 'Product tidak ditemukan', 'not_found');
    }
}

export class ProductInUseError extends DomainError {
    constructor() {
        super(
            'PRODUCT_IN_USE',
            'Produk masih dipakai data lain. Arsipkan saja',
            'conflict',
        );
    }
}

export class ProductAttributesLockedError extends DomainError {
    constructor() {
        super(
            'PRODUCT_ATTRIBUTES_LOCKED',
            'Attribute produk tidak bisa diubah setelah product punya variant',
            'conflict',
        );
    }
}

/** Daftar masalah yang harus dibereskan sebelum produk boleh berstatus active. */
export class ProductNotPublishableError extends DomainError {
    constructor(problems: readonly string[]) {
        super(
            'PRODUCT_NOT_PUBLISHABLE',
            'Produk belum lengkap untuk diterbitkan',
            'unprocessable',
            { problems },
        );
    }
}

export class ProductSlugTakenError extends DomainError {
    constructor(slug: string) {
        super('PRODUCT_SLUG_TAKEN', 'Slug produk sudah dipakai', 'conflict', {
            slug,
        });
    }
}
