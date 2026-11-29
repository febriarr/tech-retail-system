import { definePermissions } from '../../common/auth/define-permissions.js';

/**
 * Permission modul catalog. Didaftarkan di konstruktor `CatalogModule`, lalu disalin ke tabel `permission`
 * saat boot sehingga otomatis muncul di frontend untuk dipasang ke role.
 *
 * Harga dasar (company-wide) dan harga khusus outlet sengaja dipisah karena biasanya dipegang orang berbeda.
 */
export const CATALOG_PERMISSIONS = definePermissions('catalog', {
    'category:read': 'Melihat kategori',
    'category:create': 'Membuat kategori',
    'category:update': 'Mengubah kategori',
    'category:delete': 'Menghapus kategori',

    'brand:read': 'Melihat brand',
    'brand:create': 'Membuat brand',
    'brand:update': 'Mengubah brand',
    'brand:delete': 'Menghapus brand',

    'attribute:read': 'Melihat atribut dan nilainya',
    'attribute:create': 'Membuat atribut / nilai atribut',
    'attribute:update': 'Mengubah atribut / nilai atribut',
    'attribute:delete': 'Menghapus atribut / nilai atribut',

    'product:read': 'Melihat produk dan varian',
    'product:create': 'Membuat produk (beserta varian awal)',
    'product:update': 'Mengubah produk, termasuk menerbitkan / mengarsipkan',
    'product:delete': 'Menghapus produk',

    'variant:create': 'Menambah varian produk',
    'variant:update': 'Mengubah varian produk (berat, SKU, opsi)',
    'variant:delete': 'Menghapus varian produk',

    'price:update': 'Mengubah harga dasar (berlaku semua outlet)',
    'price:override': 'Mengatur harga khusus di outlet aktif',
    'visibility:update':
        'Menyembunyikan / menampilkan produk dan varian di outlet aktif',
});
