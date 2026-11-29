import { DomainError } from '../../../../common/domain/domain-error.js';

export class VariantNotFoundError extends DomainError {
    constructor() {
        super('VARIANT_NOT_FOUND', 'Varian tidak ditemukan', 'not_found');
    }
}

export class VariantSkuTakenError extends DomainError {
    constructor(sku: string) {
        super('VARIANT_SKU_TAKEN', 'SKU sudah dipakai', 'conflict', { sku });
    }
}

export class VariantBarcodeTakenError extends DomainError {
    constructor(barcode: string) {
        super('VARIANT_BARCODE_TAKEN', 'Barcode sudah dipakai', 'conflict', {
            barcode,
        });
    }
}

export type VariantOptionsFailure =
    | 'missing'
    | 'unknown-value'
    | 'duplicate-attribute'
    | 'duplicate-combination';

/** Opsi tidak cocok dengan atribut produk, tidak lengkap, atau kombinasinya kembar. */
export class VariantOptionsInvalidError extends DomainError {
    constructor(reason: VariantOptionsFailure) {
        super(
            'VARIANT_OPTIONS_INVALID',
            'Opsi varian tidak valid',
            'unprocessable',
            { reason },
        );
    }
}

export class VariantDimensionsIncompleteError extends DomainError {
    constructor() {
        super(
            'VARIANT_DIMENSIONS_INCOMPLETE',
            'Panjang, lebar, dan tinggi harus diisi semuanya atau dikosongkan semuanya',
            'unprocessable',
        );
    }
}

export class VariantInUseError extends DomainError {
    constructor() {
        super(
            'VARIANT_IN_USE',
            'Varian masih dipakai data lain. Nonaktifkan saja (active: false).',
            'conflict',
        );
    }
}

/** Produk harus selalu punya minimal satu varian. */
export class VariantIsLastError extends DomainError {
    constructor() {
        super(
            'VARIANT_IS_LAST',
            'Produk harus punya minimal satu varian. Tambah varian lain atau hapus produknya.',
            'conflict',
        );
    }
}
