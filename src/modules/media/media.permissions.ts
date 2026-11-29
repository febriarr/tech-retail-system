import { definePermissions } from '../../common/auth/define-permissions.js';

export const MEDIA_PERMISSIONS = definePermissions('media', {
    'media:read': 'Melihat pustaka media',
    'media:upload': 'Mengunggah gambar',
    'media:delete': 'Menghapus gambar',
});
