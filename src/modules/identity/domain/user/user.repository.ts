import type { User } from './user.js';

/** Port persistensi pengguna. Pembuatan akun ada di `UserProvisioner` (Better Auth), bukan di sini. */
export abstract class UserRepository {
    abstract findById(id: string): Promise<User | null>;
    abstract findByEmail(email: string): Promise<User | null>;
    /** Menyimpan posisi perusahaan pengguna (satu-satunya bagian akun yang dimiliki domain). */
    abstract save(user: User): Promise<void>;
}
