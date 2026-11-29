import { Injectable } from '@nestjs/common';
import type { CompanyRole } from '../../../../../shared/index.js';
import { UserNotFoundError } from '../../domain/user/user.errors.js';
import { UserRepository } from '../../domain/user/user.repository.js';

@Injectable()
export class SetCompanyRoleUseCase {
    constructor(private readonly users: UserRepository) {}

    /** Memberi / mencabut super_admin. Owner tidak pernah bisa diubah lewat sini. */
    async execute(
        userId: string,
        role: Extract<CompanyRole, 'super_admin'> | null,
    ): Promise<void> {
        const user = await this.users.findById(userId);
        if (!user) throw new UserNotFoundError();
        user.setCompanyRole(role);
        await this.users.save(user);
    }
}
