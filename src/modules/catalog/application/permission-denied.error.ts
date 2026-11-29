import { DomainError } from '../../../common/domain/domain-error.js';

/**
 * Izin tambahan di luar permission endpoint (mis. `price:update` saat PATCH varian mengubah harga).
 * Kode, pesan, dan `details` sama dengan `PermissionDeniedException` milik guard.
 */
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
