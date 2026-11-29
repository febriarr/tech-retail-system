/** Baris baca kategori (gambar masih berupa id; use case yang menyelesaikannya lewat modul media). */
export interface CategoryRecord {
    id: string;
    parentId: string | null;
    name: string;
    slug: string;
    position: number;
    imageId: string | null;
}

/** Sisi baca kategori. */
export abstract class CategoryQuery {
    /** Daftar datar berurutan `position, name`; client menyusun pohonnya lewat `parentId`. */
    abstract list(): Promise<CategoryRecord[]>;

    /**
     * `id` beserta seluruh sub-kategorinya; untuk filter "dalam kategori ini".
     * Melempar `CategoryNotFoundError` bila `id` tidak ada.
     */
    abstract subtreeIds(id: string): Promise<string[]>;
}
