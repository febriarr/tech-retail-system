import { DomainError } from '../../../../common/domain/domain-error.js';

export class UserNotFoundError extends DomainError {
    constructor() {
        super('USER_NOT_FOUND', 'Pengguna tidak ditemukan', 'not_found');
    }
}

export class EmailTakenError extends DomainError {
    constructor() {
        super(
            'EMAIL_TAKEN',
            'Email sudah terdaftar dan tidak bisa dipakai untuk membuat akun baru',
            'conflict',
        );
    }
}
