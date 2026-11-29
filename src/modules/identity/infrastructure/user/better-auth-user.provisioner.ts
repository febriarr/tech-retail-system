import { Injectable } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import type { CompanyRole } from '../../../../../shared/index.js';
import { UserProvisioner } from '../../application/user/user-provisioner.js';
import { User } from '../../domain/user/user.js';
import type { Auth } from '../auth/auth.js';

/**
 * Adapter `UserProvisioner`: membuat akun credential lewat internal adapter Better Auth, TANPA sesi dan
 * tanpa membuka sign-up publik. Hash password memakai algoritma Better Auth, jadi login biasa langsung bekerja.
 */
@Injectable()
export class BetterAuthUserProvisioner extends UserProvisioner {
    constructor(private readonly authService: AuthService<Auth>) {
        super();
    }

    async createWithPassword(input: {
        name: string;
        email: string;
        password: string;
        companyRole?: CompanyRole;
    }): Promise<{ id: string }> {
        const ctx = await this.authService.instance.$context;
        const passwordHash = await ctx.password.hash(input.password);
        const created = await ctx.internalAdapter.createUser(
            {
                name: input.name,
                email: User.normalizeEmail(input.email),
                emailVerified: false,
                companyRole: input.companyRole ?? null,
            },
            { method: 'admin' },
        );
        try {
            await ctx.internalAdapter.linkAccount({
                userId: created.id,
                providerId: 'credential',
                accountId: created.id,
                password: passwordHash,
            });
        } catch (error) {
            await ctx.internalAdapter.deleteUser(created.id);
            throw error;
        }
        return { id: created.id };
    }
}
