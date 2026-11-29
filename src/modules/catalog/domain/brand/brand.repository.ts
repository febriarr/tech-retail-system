import type { Brand } from './brand.js';

/** Port persistensi aggregate `Brand`. */
export abstract class BrandRepository {
    abstract findById(id: string): Promise<Brand | null>;

    abstract slugExists(slug: string): Promise<boolean>;

    /** Melempar `BrandExistsError` bila nama/slug sudah dipakai (balapan yang lolos pra-cek). */
    abstract add(brand: Brand): Promise<void>;

    /** Melempar `BrandExistsError` bila slug baru bentrok. */
    abstract save(brand: Brand): Promise<void>;

    /** Melempar `BrandInUseError` bila masih dipakai produk. */
    abstract delete(id: string): Promise<void>;
}
