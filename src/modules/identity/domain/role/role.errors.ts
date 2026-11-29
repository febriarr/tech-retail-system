import { DomainError } from '../../../../common/domain/domain-error.js';

export class RoleNotFoundError extends DomainError {
    constructor() {
        super('ROLE_NOT_FOUND', 'Role tidak ditemukan', 'not_found');
    }
}

export class RoleKeyTakenError extends DomainError {
    constructor() {
        super('ROLE_KEY_TAKEN', 'Kunci role sudah dipakai', 'conflict');
    }
}

export class RoleKeyReservedError extends DomainError {
    constructor() {
        super(
            'ROLE_KEY_RESERVED',
            'Kunci role ini dicadangkan sistem',
            'invalid',
        );
    }
}

export class RoleImmutableError extends DomainError {
    constructor() {
        super(
            'ROLE_IMMUTABLE',
            'Role bawaan sistem (owner, super_admin) tidak bisa diubah atau dihapus',
            'forbidden',
        );
    }
}

export class RoleInUseError extends DomainError {
    constructor(usage: { members: number }) {
        super(
            'ROLE_IN_USE',
            'Role masih dipakai anggota outlet. Pindahkan mereka lebih dulu.',
            'conflict',
            usage,
        );
    }
}

/** Mencegah naik pangkat: hanya boleh memberi role yang permission-nya tidak melebihi milik sendiri. */
export class RoleEscalationError extends DomainError {
    constructor(missing: readonly string[]) {
        super(
            'ROLE_ESCALATION',
            'Role ini memuat permission yang tidak Anda miliki',
            'forbidden',
            { missing },
        );
    }
}
