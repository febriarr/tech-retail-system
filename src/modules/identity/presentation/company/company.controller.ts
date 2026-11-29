import { Controller, Get } from '@nestjs/common';
import type { CompanyInfoDto } from '../../../../../shared/index.js';
import { GetCompanyInfoUseCase } from '../../application/company/get-company-info.use-case.js';

@Controller('company')
export class CompanyController {
    constructor(private readonly getCompanyInfo: GetCompanyInfoUseCase) {}

    /** Info perusahaan untuk pengguna yang login. */
    @Get()
    info(): Promise<CompanyInfoDto> {
        return this.getCompanyInfo.execute();
    }
}
