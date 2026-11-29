import type { Category } from './category.js';

/** Port persistensi aggregate `Category`. */
export abstract class CategoryRepository {
    /** Seluruh kategori berurutan `position, name`. Jumlahnya kecil (ratusan), jadi pohon dibangun di memori. */
    abstract findAll(): Promise<Category[]>;

    abstract findById(id: string): Promise<Category | null>;

    abstract slugExists(slug: string): Promise<boolean>;

    abstract add(category: Category): Promise<void>;

    abstract save(category: Category): Promise<void>;

    /** Melempar `CategoryInUseError` bila masih punya sub-kategori atau produk. */
    abstract delete(id: string): Promise<void>;
}
