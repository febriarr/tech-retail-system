import { DomainError } from '../../../../common/domain/domain-error.js';

export class CompanyRoleForbiddenError extends DomainError {
    constructor() {
        super(
            'COMPANY_ROLE_FORBIDDEN',
            'Aksi ini hanya untuk peran tingkat perusahaan',
            'forbidden',
        );
    }
}

export class CompanyNotSetupError extends DomainError {
    constructor() {
        super(
            'COMPANY_NOT_SETUP',
            'Perusahaan belum disetup. Jalankan setup awal lebih dulu.',
            'conflict',
        );
    }
}

export class CompanyAlreadySetupError extends DomainError {
    constructor() {
        super('COMPANY_ALREADY_SETUP', 'Perusahaan sudah disetup', 'conflict');
    }
}
