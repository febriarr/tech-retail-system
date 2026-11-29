import { Injectable } from '@nestjs/common';
import { CompanyRepository } from '../../domain/company/company.repository.js';

@Injectable()
export class GetSetupStatusUseCase {
    constructor(private readonly companies: CompanyRepository) {}

    async execute(): Promise<{ isSetup: boolean }> {
        return { isSetup: (await this.companies.find()) !== null };
    }
}
