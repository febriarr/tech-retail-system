import { DomainError } from '../../../../common/domain/domain-error.js';

export class BrandNotFoundError extends DomainError {
    constructor() {
        super('BRAND_NOT_FOUND', 'Brand tidak ditemukan', 'not_found');
    }
}

export class BrandExistsError extends DomainError {
    constructor() {
        super('BRAND_EXISTS', 'Brand dengan nama itu sudah ada', 'conflict');
    }
}

export class BrandInUseError extends DomainError {
    constructor() {
        super('BRAND_IN_USE', 'Brand masih dipakai produk', 'conflict');
    }
}
