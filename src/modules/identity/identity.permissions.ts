import { definePermissions } from '../../common/auth/define-permissions.js';

export const IDENTITY_PERMISSIONS = definePermissions('identity', {
    'member:read': 'Melihat anggota outlet dan role yang bisa ditetapkan',
    'member:create': 'Menambah anggota outlet',
    'member:update': 'Mengubah role anggota outlet',
    'member:delete': 'Mengeluarkan anggota dari outlet',
});
