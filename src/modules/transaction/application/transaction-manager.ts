/**
 * Bagaimana `run` bersikap bila sudah ada transaksi aktif:
 *  - `required`    (bawaan) bergabung ke transaksi yang ada; membuat yang baru bila belum ada.
 *  - `nested`      savepoint di dalam transaksi yang ada: bila blok ini gagal, hanya blok ini yang di-rollback
 *                  dan pemanggil boleh menangkap error-nya lalu melanjutkan. Tanpa transaksi aktif = `required`.
 *  - `requiresNew` transaksi terpisah (koneksi lain), commit/rollback-nya tidak terikat transaksi luar.
 *                  Untuk jejak audit atau pencatatan yang harus tetap tersimpan walau transaksi luar gagal.
 */
export type TransactionPropagation = 'required' | 'nested' | 'requiresNew';

export interface TransactionOptions {
    propagation?: TransactionPropagation;
    /** Hanya berlaku bila transaksi BARU dibuat (bukan saat bergabung atau savepoint). */
    isolationLevel?: 'read committed' | 'repeatable read' | 'serializable';
}

export type AfterCommitHook = () => void | Promise<void>;

/**
 * Port transaksi untuk layer application. Use case membungkus unit of work-nya; semua repository dan
 * query service yang dipanggil di dalamnya (modul mana pun) otomatis memakai transaksi yang sama, tanpa
 * ada parameter `tx` yang dilempar:
 *
 *   await this.transactions.run(async () => {
 *       await this.orders.save(order);            // modul Sales
 *       await this.stock.reserve(order.lines);    // modul Inventory (lewat API publiknya)
 *   });
 *
 * Aturan: semua pekerjaan di dalam `run` harus di-`await` sebelum fungsinya selesai. Pekerjaan yang masih
 * berjalan setelah commit akan memakai koneksi biasa, bukan transaksi.
 */
export abstract class TransactionManager {
    /** Commit bila `work` selesai, rollback (dan lempar ulang errornya) bila melempar. */
    abstract run<T>(
        work: () => Promise<T>,
        options?: TransactionOptions,
    ): Promise<T>;

    /** true bila dipanggil di dalam transaksi aktif. */
    abstract get isActive(): boolean;

    /**
     * Menjalankan `hook` SETELAH transaksi terluar berhasil commit (kirim email, publish event, hapus
     * objek di storage). Di dalam savepoint yang di-rollback, hook ikut dibuang. Tanpa transaksi aktif,
     * hook langsung dijalankan. Error hook dicatat di log dan tidak membatalkan hasil yang sudah commit.
     */
    abstract afterCommit(hook: AfterCommitHook): void;
}
