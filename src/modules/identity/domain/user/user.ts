import type { CompanyRole } from '../../../../../shared/index.js';
import { CompanyRoleForbiddenError } from '../company/company.errors.js';
import { toCompanyRole } from '../company/company-role.js';

export interface UserProps {
    id: string;
    name: string;
    email: string;
    /** Nilai mentah dari database; gunakan `companyRole` untuk yang sudah disempitkan. */
    companyRole: string | null;
}

/**
 * Pengguna global. Akun (kredensial, sesi) dikelola Better Auth; domain hanya memegang posisi di perusahaan.
 * Pelanggan = pengguna tanpa peran perusahaan dan tanpa keanggotaan outlet.
 */
export class User {
    private constructor(private readonly props: UserProps) {}

    static restore(props: UserProps): User {
        return new User({ ...props });
    }

    /** Email selalu disimpan huruf kecil dan tanpa spasi tepi. */
    static normalizeEmail(email: string): string {
        return email.trim().toLowerCase();
    }

    get id(): string {
        return this.props.id;
    }
    get name(): string {
        return this.props.name;
    }
    get email(): string {
        return this.props.email;
    }
    get companyRole(): CompanyRole | null {
        return toCompanyRole(this.props.companyRole);
    }

    /** Memberi / mencabut super_admin. Owner tidak pernah bisa diubah lewat sini. */
    setCompanyRole(role: Extract<CompanyRole, 'super_admin'> | null): void {
        if (this.companyRole === 'owner') throw new CompanyRoleForbiddenError();
        this.props.companyRole = role;
    }

    /** Nilai mentah untuk disimpan. */
    get rawCompanyRole(): string | null {
        return this.props.companyRole;
    }
}
