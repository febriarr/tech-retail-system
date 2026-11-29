export interface CompanyUserRecord {
    id: string;
    name: string;
    email: string;
    companyRole: string | null;
    outletCount: number;
}

/** Sisi baca pengguna untuk pengelolaan peran perusahaan. */
export abstract class CompanyUserQuery {
    /** Urut nama; `q` mencari di nama dan email. */
    abstract search(input: {
        q: string | undefined;
        limit: number;
        offset: number;
    }): Promise<{ records: CompanyUserRecord[]; total: number }>;
}
