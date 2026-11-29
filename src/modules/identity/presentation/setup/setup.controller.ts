import { Body, Controller, Get, Post } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import {
    setupInputSchema,
    type SetupInput,
    type SetupStatusDto,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { GetSetupStatusUseCase } from '../../application/company/get-setup-status.use-case.js';
import { SetupCompanyUseCase } from '../../application/company/setup-company.use-case.js';

@Controller('setup')
@AllowAnonymous()
export class SetupController {
    constructor(
        private readonly getStatus: GetSetupStatusUseCase,
        private readonly setupCompany: SetupCompanyUseCase,
    ) {}

    @Get()
    status(): Promise<SetupStatusDto> {
        return this.getStatus.execute();
    }

    /** Hanya berhasil SEKALI: membuat perusahaan + owner. Setelah itu 409. */
    @Post()
    async setup(
        @Body(new ZodPipe(setupInputSchema)) body: SetupInput,
    ): Promise<SetupStatusDto> {
        await this.setupCompany.execute(body);
        return { isSetup: true };
    }
}
