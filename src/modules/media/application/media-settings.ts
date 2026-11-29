/** Port konfigurasi modul media (nilai nyatanya dari env, tetapi use case tidak tahu itu). */
export abstract class MediaSettings {
    /** Ukuran maksimum satu berkas (byte). */
    abstract get maxBytes(): number;
    /** Umur maksimum tiket `pending` sebelum dibuang pembersih (ms). */
    abstract get pendingTtlMs(): number;
    /** Selang pembersihan upload yatim (ms). 0 = dimatikan. */
    abstract get cleanupIntervalMs(): number;
}
