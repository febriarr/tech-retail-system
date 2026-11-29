import { CompanyNotSetupError } from './company.errors.js';

export interface CompanyProps {
    name: string;
    ownerUserId: string | null;
    createdAt: Date;
}

/**
 * Satu instalasi = satu perusahaan (agregat tunggal). Keberadaannya sekaligus penanda "sudah setup":
 * setup hanya boleh berhasil sekali seumur instalasi.
 */
export class Company {
    private constructor(private readonly props: CompanyProps) {}

    /** Perusahaan baru yang belum punya owner (owner ditetapkan setelah akunnya dibuat). */
    static found(name: string, now: Date = new Date()): Company {
        return new Company({ name, ownerUserId: null, createdAt: now });
    }

    static restore(props: CompanyProps): Company {
        return new Company({ ...props });
    }

    /** Aturan "wajib sudah setup" (mis. sebelum membuat outlet). */
    static assertSetup(company: Company | null): Company {
        if (!company) throw new CompanyNotSetupError();
        return company;
    }

    get name(): string {
        return this.props.name;
    }
    get ownerUserId(): string | null {
        return this.props.ownerUserId;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }

    assignOwner(userId: string): void {
        this.props.ownerUserId = userId;
    }
}
