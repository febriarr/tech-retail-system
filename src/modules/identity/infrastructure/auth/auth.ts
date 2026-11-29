import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { organization } from 'better-auth/plugins';
import { AUTH_BASE_PATH } from '../../../../config/auth.constants.js';
import type { Env } from '../../../../config/env.js';
import type { Db } from '../../../../database/db.js';
import * as authSchema from './auth.schema.js';

export interface AuthDeps {
    db: Db;
    env: Pick<
        Env,
        'BETTER_AUTH_SECRET' | 'BETTER_AUTH_URL' | 'STOREFRONT_ORIGINS'
    >;
}

/**
 * Better Auth untuk satu perusahaan dengan banyak outlet.
 *
 *  - outlet = `organization`, keanggotaan outlet = `member` (plugin organization).
 *  - `user.companyRole` (owner | super_admin) = akses ke SEMUA outlet tanpa diundang.
 *  - Role & permission outlet bersifat dinamis (tabel `role`/`permission`, lihat identity.schema.ts), BUKAN
 *    access-control statis plugin. Karena itu seluruh endpoint HTTP plugin organization dimatikan; pengelolaan
 *    outlet/anggota/role lewat controller kita sendiri yang memakai permission dinamis.
 */
export function createAuth({ db, env }: AuthDeps) {
    const orgPlugin = organization({
        allowUserToCreateOrganization: false,
        schema: {
            organization: {
                additionalFields: {
                    /** 'active' | 'suspended'. Outlet suspended hanya bisa diakses owner/super_admin. */
                    status: {
                        type: 'string',
                        required: true,
                        defaultValue: 'active',
                        input: false,
                    },
                },
            },
        },
    });

    return betterAuth({
        appName: 'Tech Retail',
        baseURL: env.BETTER_AUTH_URL,
        basePath: AUTH_BASE_PATH,
        secret: env.BETTER_AUTH_SECRET,
        /** Origin storefront terpisah: tanpa ini sign-in/sign-up dari sana ditolak sebagai CSRF. */
        trustedOrigins: env.STOREFRONT_ORIGINS,
        database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
        emailAndPassword: { enabled: true, minPasswordLength: 8 },
        user: {
            additionalFields: {
                /** Peran tingkat perusahaan. `input: false` => tidak bisa diisi/diubah dari sign-up atau update-user. */
                companyRole: {
                    type: 'string',
                    required: false,
                    input: false,
                },
            },
        },
        plugins: [orgPlugin],
        disabledPaths: Object.values(orgPlugin.endpoints).map((e) => e.path),
    });
}

export type Auth = ReturnType<typeof createAuth>;
