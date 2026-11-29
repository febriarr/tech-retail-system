import type { CompanyRole } from '../../../../../shared/index.js';

export interface SystemRoleDefinition {
    key: CompanyRole;
    name: string;
    description: string;
}

/**
 * Role bawaan sistem. Isinya "semua permission" dan hanya hidup di kode, bukan di database, sehingga
 * tidak bisa diubah/dihapus dari frontend dan otomatis mencakup permission baru.
 */
export const SYSTEM_ROLES: readonly SystemRoleDefinition[] = [
    {
        key: 'owner',
        name: 'Owner',
        description: 'Pemilik perusahaan. Akses penuh ke semua outlet.',
    },
    {
        key: 'super_admin',
        name: 'Super Admin',
        description: 'Administrator perusahaan. Akses penuh ke semua outlet.',
    },
];
