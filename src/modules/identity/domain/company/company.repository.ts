import type { Company } from './company.js';

/** Port persistensi perusahaan (baris tunggal). */
export abstract class CompanyRepository {
    abstract find(): Promise<Company | null>;

    /**
     * Mengklaim setup: menyimpan perusahaan bila belum ada. Mengembalikan false bila sudah ada
     * (kunci tetap di database menolak setup yang berlomba).
     */
    abstract tryFound(company: Company): Promise<boolean>;

    abstract save(company: Company): Promise<void>;

    /** Membatalkan klaim setup (kompensasi bila pembuatan owner gagal). */
    abstract release(): Promise<void>;
}
