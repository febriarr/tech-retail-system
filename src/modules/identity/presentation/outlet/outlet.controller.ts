import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import {
    createOutletInputSchema,
    updateOutletInputSchema,
    type CreateOutletInput,
    type OutletDto,
    type UpdateOutletInput,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { CreateOutletUseCase } from '../../application/outlet/create-outlet.use-case.js';
import { ListOutletsUseCase } from '../../application/outlet/list-outlets.use-case.js';
import { UpdateOutletUseCase } from '../../application/outlet/update-outlet.use-case.js';
import { CompanyOnly } from '../access/company-only.decorator.js';
import { presentOutlet } from './outlet.presenter.js';

/** Pengelolaan outlet = tingkat perusahaan (owner / super_admin). */
@Controller('outlets')
@CompanyOnly()
export class OutletController {
    constructor(
        private readonly listOutlets: ListOutletsUseCase,
        private readonly createOutlet: CreateOutletUseCase,
        private readonly updateOutlet: UpdateOutletUseCase,
    ) {}

    @Get()
    async list(): Promise<OutletDto[]> {
        return (await this.listOutlets.execute()).map(presentOutlet);
    }

    @Post()
    async create(
        @Body(new ZodPipe(createOutletInputSchema)) body: CreateOutletInput,
    ): Promise<OutletDto> {
        return presentOutlet(await this.createOutlet.execute(body));
    }

    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body(new ZodPipe(updateOutletInputSchema)) body: UpdateOutletInput,
    ): Promise<OutletDto> {
        return presentOutlet(await this.updateOutlet.execute(id, body));
    }
}
