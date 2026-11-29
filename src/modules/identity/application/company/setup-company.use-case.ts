import { Injectable } from '@nestjs/common';
import type { SetupInput } from '../../../../../shared/index.js';
import { Company } from '../../domain/company/company.js';
import { CompanyAlreadySetupError } from '../../domain/company/company.errors.js';
import { CompanyRepository } from '../../domain/company/company.repository.js';
import { EmailTakenError } from '../../domain/user/user.errors.js';
import { User } from '../../domain/user/user.js';
import { UserRepository } from '../../domain/user/user.repository.js';
import { UserProvisioner } from '../user/user-provisioner.js';

/** Setup awal sekali seumur instalasi: membuat perusahaan + akun owner. Setelah itu selalu ditolak. */
@Injectable()
export class SetupCompanyUseCase {
    constructor(
        private readonly companies: CompanyRepository,
        private readonly users: UserRepository,
        private readonly provisioner: UserProvisioner,
    ) {}

    async execute(input: SetupInput): Promise<{ ownerUserId: string }> {
        const email = User.normalizeEmail(input.email);
        if (await this.users.findByEmail(email)) throw new EmailTakenError();

        const company = Company.found(input.companyName);
        if (!(await this.companies.tryFound(company))) {
            throw new CompanyAlreadySetupError();
        }

        // Akun dibuat Better Auth dengan handle database sendiri, jadi tidak bisa ikut transaksi:
        // bila gagal, klaim setup dilepas lagi (kompensasi manual).
        try {
            const owner = await this.provisioner.createWithPassword({
                name: input.ownerName,
                email,
                password: input.password,
                companyRole: 'owner',
            });
            company.assignOwner(owner.id);
            await this.companies.save(company);
            return { ownerUserId: owner.id };
        } catch (error) {
            await this.companies.release();
            throw error;
        }
    }
}
