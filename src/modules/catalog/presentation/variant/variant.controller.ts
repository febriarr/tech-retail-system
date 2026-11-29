import {
    Body,
    Controller,
    Delete,
    HttpCode,
    Param,
    Patch,
    Post,
} from '@nestjs/common';
import {
    createVariantInputSchema,
    updateVariantInputSchema,
    type CreateVariantInput,
    type UpdateVariantInput,
    type VariantDto,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { RequirePermission } from '../../../identity/index.js';
import { CreateVariantUseCase } from '../../application/variant/create-variant.use-case.js';
import { DeleteVariantUseCase } from '../../application/variant/delete-variant.use-case.js';
import { UpdateVariantUseCase } from '../../application/variant/update-variant.use-case.js';
import { presentVariant } from './variant.presenter.js';

@Controller('catalog/products/:productId/variants')
export class VariantController {
    constructor(
        private readonly createVariant: CreateVariantUseCase,
        private readonly updateVariant: UpdateVariantUseCase,
        private readonly deleteVariant: DeleteVariantUseCase,
    ) {}

    @Post()
    @RequirePermission('variant:create')
    async create(
        @Param('productId') productId: string,
        @Body(new ZodPipe(createVariantInputSchema)) body: CreateVariantInput,
    ): Promise<VariantDto> {
        return presentVariant(await this.createVariant.execute(productId, body));
    }

    /** Mengubah `price` (harga dasar) juga membutuhkan `price:update`; dicek di use case. */
    @Patch(':variantId')
    @RequirePermission('variant:update')
    async update(
        @Param('productId') productId: string,
        @Param('variantId') variantId: string,
        @Body(new ZodPipe(updateVariantInputSchema)) body: UpdateVariantInput,
    ): Promise<VariantDto> {
        return presentVariant(
            await this.updateVariant.execute(productId, variantId, body),
        );
    }

    @Delete(':variantId')
    @HttpCode(204)
    @RequirePermission('variant:delete')
    remove(
        @Param('productId') productId: string,
        @Param('variantId') variantId: string,
    ): Promise<void> {
        return this.deleteVariant.execute(productId, variantId);
    }
}
