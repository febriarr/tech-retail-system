import { DomainError } from '../../../../common/domain/domain-error.js';

export class TenantRequiredError extends DomainError {
    constructor() {
        super(
            'TENANT_REQUIRED',
            'Outlet tidak ditentukan. Kirim header X-Tenant-Id.',
            'invalid',
        );
    }
}

export class TenantNotFoundError extends DomainError {
    constructor() {
        super('TENANT_NOT_FOUND', 'Tenant tidak ditemukan', 'not_found');
    }
}

export class TenantSuspendedError extends DomainError {
    constructor() {
        super('TENANT_SUSPENDED', 'Tenant sedang dinonaktifkan', 'forbidden');
    }
}

export class TenantAccessDeniedError extends DomainError {
    constructor() {
        super(
            'TENANT_ACCESS_DENIED',
            'Anda tidak punya akses ke tenant ini',
            'forbidden',
        );
    }
}

export class TenantRoleForbiddenError extends DomainError {
    constructor() {
        super(
            'TENANT_ROLE_FORBIDDEN',
            'Peran Anda tidak diizinkan untuk aksi ini',
            'forbidden',
        );
    }
}
