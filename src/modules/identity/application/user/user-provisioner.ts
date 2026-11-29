import type { CompanyRole } from '../../../../../shared/index.js';

/**
 * Port pembuatan akun credential (email + password) TANPA membuat sesi dan tanpa membuka sign-up publik.
 * Dipakai untuk setup owner dan pembuatan akun staf oleh admin.
 *
 * Catatan transaksi: adapter-nya (Better Auth) memakai handle database sendiri, jadi pembuatan akun TIDAK
 * ikut `TransactionManager`. Pemanggil yang perlu atomik harus membatalkan sendiri (lihat `SetupCompanyUseCase`).
 */
export abstract class UserProvisioner {
    abstract createWithPassword(input: {
        name: string;
        email: string;
        password: string;
        companyRole?: CompanyRole;
    }): Promise<{ id: string }>;
}
