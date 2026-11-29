import type { Media } from './media.js';

export interface MediaPage {
    items: Media[];
    total: number;
}

/** Port persistensi aggregate `Media`. */
export abstract class MediaRepository {
    /** Menyimpan media baru (`pending`). */
    abstract add(media: Media): Promise<void>;

    /** Menyimpan perubahan media yang sudah ada. Melempar `MediaNotFoundError` bila barisnya sudah hilang. */
    abstract save(media: Media): Promise<void>;

    abstract findById(id: string): Promise<Media | null>;

    /** Hanya media `ready`; id yang tidak ada atau belum dikonfirmasi tidak muncul. */
    abstract findReadyByIds(ids: readonly string[]): Promise<Media[]>;

    abstract listReady(page: { limit: number; offset: number }): Promise<MediaPage>;

    /** Melempar `MediaInUseError` bila media masih dipakai tabel lain. */
    abstract delete(id: string): Promise<void>;

    /** Menghapus baris `pending` yang lebih tua dari `before` dan mengembalikan path objeknya. */
    abstract deleteStalePending(before: Date): Promise<string[]>;
}
