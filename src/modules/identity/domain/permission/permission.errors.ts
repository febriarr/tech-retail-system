import { DomainError } from '../../../../common/domain/domain-error.js';

export class PermissionNotFoundError extends DomainError {
    constructor(keys: readonly string[]) {
        super(
            'PERMISSION_NOT_FOUND',
            'Permission tidak dikenal atau tidak aktif',
            'not_found',
            { keys },
        );
    }
}

export class PermissionKeyTakenError extends DomainError {
    constructor() {
        super('PERMISSION_KEY_TAKEN', 'Kunci permission sudah ada', 'conflict');
    }
}

export class PermissionImmutableError extends DomainError {
    constructor() {
        super(
            'PERMISSION_IMMUTABLE',
            'Permission bawaan kode tidak bisa dihapus',
            'conflict',
        );
    }
}

/** Pelaku tidak memegang permission yang dituntut sebuah aksi (dilempar guard dan use case). */
export class PermissionDeniedError extends DomainError {
    constructor(required: readonly string[]) {
        super(
            'PERMISSION_DENIED',
            'Anda tidak punya izin untuk aksi ini',
            'forbidden',
            { required },
        );
    }
}
