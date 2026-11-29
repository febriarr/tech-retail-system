/** Mengubah nama menjadi slug URL-aman (huruf kecil, angka, `-`). */
export function slugify(name: string, fallback: string): string {
    const slug = name
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 70)
        .replace(/-+$/g, '');
    return slug.length >= 2 ? slug : fallback;
}

/** `base`, lalu `base-2`, `base-3`, ... sampai ketemu yang belum dipakai. */
export async function uniqueSlug(
    base: string,
    isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
    for (let n = 1; n <= 50; n++) {
        const candidate = n === 1 ? base : `${base}-${n}`;
        if (!(await isTaken(candidate))) return candidate;
    }
    return `${base}-${Date.now().toString(36)}`;
}
