import { Injectable } from '@nestjs/common';
import { CompanyRepository } from '../../domain/company/company.repository.js';

@Injectable()
export class GetCompanyInfoUseCase {
    constructor(private readonly companies: CompanyRepository) {}

    async execute(): Promise<{ name: string | null }> {
        return { name: (await this.companies.find())?.name ?? null };
    }
}
