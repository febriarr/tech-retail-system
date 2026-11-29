import type { Attribute } from './attribute.js';

/** Port persistensi aggregate `Attribute` (atribut + nilai-nilainya). */
export abstract class AttributeRepository {
    abstract findById(id: string): Promise<Attribute | null>;

    /**
     * Seperti `findById`, tetapi mengunci barisnya sampai transaksi berakhir, supaya dua perubahan
     * bersamaan pada atribut yang sama tidak saling menimpa. Dipanggil di dalam `TransactionManager.run`.
     */
    abstract findByIdForUpdate(id: string): Promise<Attribute | null>;

    abstract findByIds(ids: readonly string[]): Promise<Attribute[]>;

    /** Peta `valueId -> attributeId` untuk nilai-nilai yang ada; id yang tidak ada tidak muncul. */
    abstract findValueOwners(
        valueIds: readonly string[],
    ): Promise<Map<string, string>>;

    /** Melempar `AttributeExistsError` (nama) / `AttributeValueExistsError` (nilai) pada bentrok unik. */
    abstract add(attribute: Attribute): Promise<void>;

    /**
     * Menyamakan baris database dengan aggregate (nama, nilai baru/berubah/terhapus). Melempar
     * `AttributeInUseError` bila nilai yang dihapus masih dipakai varian.
     */
    abstract save(attribute: Attribute): Promise<void>;

    /** Nilainya ikut terhapus. Melempar `AttributeInUseError` bila dipakai produk. */
    abstract delete(id: string): Promise<void>;
}
