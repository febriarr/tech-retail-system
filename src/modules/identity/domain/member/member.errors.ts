import { DomainError } from '../../../../common/domain/domain-error.js';

export class MemberNotFoundError extends DomainError {
    constructor() {
        super(
            'MEMBER_NOT_FOUND',
            'Anggota outlet tidak ditemukan',
            'not_found',
        );
    }
}

export class MemberExistsError extends DomainError {
    constructor() {
        super(
            'MEMBER_EXISTS',
            'Pengguna sudah menjadi anggota outlet ini',
            'conflict',
        );
    }
}

/** Mengubah / mengeluarkan diri sendiri dilarang agar tidak bisa menaikkan atau mengunci akses sendiri. */
export class MemberSelfChangeError extends DomainError {
    constructor() {
        super(
            'MEMBER_SELF_CHANGE',
            'Anda tidak bisa mengubah keanggotaan Anda sendiri',
            'forbidden',
        );
    }
}
