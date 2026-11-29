/** Pengguna yang sedang login, sebatas yang dibutuhkan layer application (tanpa tipe Better Auth). */
export interface AuthenticatedUser {
    id: string;
    name: string;
    email: string;
    /** Nilai mentah dari database; sempitkan dengan `toCompanyRole`. */
    companyRole?: string | null | undefined;
}
