import { randomUUID } from 'node:crypto';

/** Mengubah nama outlet menjadi slug URL-aman (huruf kecil, angka, `-`). */
export function slugify(name: string): string {
    const slug = name
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
        .replace(/-+$/g, '');
    return slug.length >= 2 ? slug : 'outlet';
}

/** Slug otomatis: `nama`, lalu `nama-2`, `nama-3`, ... `exists` menjawab apakah slug sudah dipakai. */
export async function pickFreeSlug(
    name: string,
    exists: (slug: string) => Promise<boolean>,
): Promise<string> {
    const base = slugify(name);
    for (let n = 1; n <= 50; n++) {
        const candidate = n === 1 ? base : `${base}-${n}`;
        if (!(await exists(candidate))) return candidate;
    }
    return `${base}-${randomUUID().slice(0, 8)}`;
}
