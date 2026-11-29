import type { Product } from './product.js';

/** Port persistensi aggregate `Product` (termasuk daftar atribut dan galeri). */
export abstract class ProductRepository {
    abstract findById(id: string): Promise<Product | null>;

    abstract slugExists(slug: string): Promise<boolean>;

    /** Melempar `ProductSlugTakenError` bila slug direbut request lain (balapan yang lolos pra-cek). */
    abstract add(product: Product): Promise<void>;

    /** Atribut pembentuk varian tidak ikut diubah; galeri disamakan dengan aggregate. */
    abstract save(product: Product): Promise<void>;

    /** Melempar `ProductInUseError` bila varian produk dipakai tabel modul lain. */
    abstract delete(id: string): Promise<void>;
}
