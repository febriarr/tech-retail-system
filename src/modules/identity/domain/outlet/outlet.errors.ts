import { DomainError } from '../../../../common/domain/domain-error.js';

export class OutletSlugTakenError extends DomainError {
    constructor() {
        super('OUTLET_SLUG_TAKEN', 'Slug outlet sudah dipakai', 'conflict');
    }
}

export class OutletNotOnlineError extends DomainError {
    constructor() {
        super(
            'OUTLET_NOT_ONLINE',
            'Outlet ini belum mengaktifkan penjualan online',
            'conflict',
        );
    }
}

export class OutletIsDefaultOnlineError extends DomainError {
    constructor() {
        super(
            'OUTLET_IS_DEFAULT_ONLINE',
            'Outlet ini adalah default penjualan online. Pindahkan default ke outlet lain lebih dulu.',
            'conflict',
        );
    }
}
