import {
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Query,
} from '@nestjs/common';
import {
    listOutletProductsQuerySchema,
    setOutletVariantInputSchema,
    setVisibilityInputSchema,
    type ListOutletProductsQuery,
    type OutletProductDto,
    type SetOutletVariantInput,
    type SetVisibilityInput,
    type VisibilityResultDto,
} from '../../../../../shared/index.js';
import { paginationMetadata } from '../../../../common/api-response/pagination-metadata.js';
import {
    withMetadata,
    type WithMetadata,
} from '../../../../common/api-response/with-metadata.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { RequirePermission, TenantScoped } from '../../../identity/index.js';
import { ListOutletProductsUseCase } from '../../application/outlet-catalog/list-outlet-products.use-case.js';
import { SetOutletVariantUseCase } from '../../application/outlet-catalog/set-outlet-variant.use-case.js';
import { SetOutletVisibilityUseCase } from '../../application/outlet-catalog/set-outlet-visibility.use-case.js';
import { presentOutletProduct } from './outlet-catalog.presenter.js';

/** Katalog untuk outlet di `X-Tenant-Id`: harga khusus dan visibilitas produk/varian. */
@Controller('catalog/outlet')
export class OutletCatalogController {
    constructor(
        private readonly listOutletProducts: ListOutletProductsUseCase,
        private readonly setOutletVariant: SetOutletVariantUseCase,
        private readonly setOutletVisibility: SetOutletVisibilityUseCase,
    ) {}

    /** Produk aktif + status di outlet ini. `visibility=hidden` / `overridden=true` untuk meninjau pengecualian. */
    @Get('products')
    @RequirePermission('product:read')
    async list(
        @Query(new ZodPipe(listOutletProductsQuerySchema))
        query: ListOutletProductsQuery,
    ): Promise<WithMetadata<OutletProductDto[]>> {
        const { items, total } = await this.listOutletProducts.execute(query);
        return withMetadata(
            items.map(presentOutletProduct),
            paginationMetadata({
                page: query.page,
                perPage: query.perPage,
                total,
            }),
        );
    }

    /**
     * Harga khusus dan/atau sembunyikan satu varian. Permission dicek per field di use case
     * (`price:override`, `visibility:update`), jadi cukup `@TenantScoped()` di sini.
     */
    @Patch('variants/:variantId')
    @HttpCode(204)
    @TenantScoped()
    setVariant(
        @Param('variantId') variantId: string,
        @Body(new ZodPipe(setOutletVariantInputSchema))
        body: SetOutletVariantInput,
    ): Promise<void> {
        return this.setOutletVariant.execute(variantId, body);
    }

    /** Sembunyikan / tampilkan banyak produk sekaligus (pilihan, filter, atau semuanya). */
    @Post('visibility')
    @HttpCode(200)
    @RequirePermission('visibility:update')
    setVisibility(
        @Body(new ZodPipe(setVisibilityInputSchema)) body: SetVisibilityInput,
    ): Promise<VisibilityResultDto> {
        return this.setOutletVisibility.execute(body);
    }
}
