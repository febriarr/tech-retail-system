/** Path objek di bucket. Acak dan tidak pernah dipakai ulang, sehingga aman di-cache selamanya. */
export const mediaKey = (id: string): string => `media/${id}.webp`;

/** Gambar tidak pernah ditimpa (ganti gambar = media baru), jadi boleh di-cache selamanya oleh CDN dan browser. */
export const MEDIA_CACHE_CONTROL = 'public, max-age=31536000, immutable';
