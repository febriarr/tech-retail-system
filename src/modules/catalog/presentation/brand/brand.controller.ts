import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
} from '@nestjs/common';
import {
    createBrandInputSchema,
    updateBrandInputSchema,
    type BrandDto,
    type CreateBrandInput,
    type UpdateBrandInput,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { RequirePermission } from '../../../identity/index.js';
import { CreateBrandUseCase } from '../../application/brand/create-brand.use-case.js';
import { DeleteBrandUseCase } from '../../application/brand/delete-brand.use-case.js';
import { ListBrandsUseCase } from '../../application/brand/list-brands.use-case.js';
import { UpdateBrandUseCase } from '../../application/brand/update-brand.use-case.js';
import { presentBrand } from './brand.presenter.js';

@Controller('catalog/brands')
export class BrandController {
    constructor(
        private readonly listBrands: ListBrandsUseCase,
        private readonly createBrand: CreateBrandUseCase,
        private readonly updateBrand: UpdateBrandUseCase,
        private readonly deleteBrand: DeleteBrandUseCase,
    ) {}

    @Get()
    @RequirePermission('brand:read')
    async list(): Promise<BrandDto[]> {
        return (await this.listBrands.execute()).map(presentBrand);
    }

    @Post()
    @RequirePermission('brand:create')
    async create(
        @Body(new ZodPipe(createBrandInputSchema)) body: CreateBrandInput,
    ): Promise<BrandDto> {
        return presentBrand(await this.createBrand.execute(body));
    }

    @Patch(':id')
    @RequirePermission('brand:update')
    async update(
        @Param('id') id: string,
        @Body(new ZodPipe(updateBrandInputSchema)) body: UpdateBrandInput,
    ): Promise<BrandDto> {
        return presentBrand(await this.updateBrand.execute(id, body));
    }

    @Delete(':id')
    @HttpCode(204)
    @RequirePermission('brand:delete')
    remove(@Param('id') id: string): Promise<void> {
        return this.deleteBrand.execute(id);
    }
}
