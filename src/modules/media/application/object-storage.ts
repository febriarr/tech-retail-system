export interface PresignedPut {
    url: string;
    /** Headers yang wajib dikirim client persis seperti ini (ikut ditandatangani)
     */
    headers: Record<string, string>;
}

export interface ObjectHead {
    sizeBytes: number;
    contentType: string | undefined;
}

/**
 * Penyimpanan Object. Kelas abstrak ini sekaligus token DI, sehingga test memakai penyimpanan memory
 * dan production memakai cloudflare R2
 */
export abstract class ObjectStorage {
    abstract presignPut(input: {
        key: string;
        contentType: string;
        cacheControl: string;
        expiresInSeconds: number;
    }): Promise<PresignedPut>;

    /**
     * `null` bila object belum ada.
     */
    abstract head(key: string): Promise<ObjectHead | null>;

    /**
     * `length` byte pertama object.
     */
    abstract readStart(key: string, length: number): Promise<Uint8Array>;

    /**
     * Idempotent: menghapus object yang tidak ada bukan error.
     */
    abstract delete(key: string): Promise<void>;
}
