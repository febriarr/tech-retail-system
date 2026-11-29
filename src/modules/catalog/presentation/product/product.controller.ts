import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Query,
} from '@nestjs/common';
import {
    createProductInputSchema,
    listProductsQuerySchema,
    updateProductInputSchema,
    type CreateProductInput,
    type ListProductsQuery,
    type ProductDto,
    type ProductListItemDto,
    type UpdateProductInput,
} from '../../../../../shared/index.js';
import { paginationMetadata } from '../../../../common/api-response/pagination-metadata.js';
import {
    withMetadata,
    type WithMetadata,
} from '../../../../common/api-response/with-metadata.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { RequirePermission } from '../../../identity/index.js';
import { CreateProductUseCase } from '../../application/product/create-product.use-case.js';
import { DeleteProductUseCase } from '../../application/product/delete-product.use-case.js';
import { GetProductUseCase } from '../../application/product/get-product.use-case.js';
import { ListProductsUseCase } from '../../application/product/list-products.use-case.js';
import { UpdateProductUseCase } from '../../application/product/update-product.use-case.js';
import { presentProduct, presentProductListItem } from './product.presenter.js';

@Controller('catalog/products')
export class ProductController {
    constructor(
        private readonly listProducts: ListProductsUseCase,
        private readonly getProduct: GetProductUseCase,
        private readonly createProduct: CreateProductUseCase,
        private readonly updateProduct: UpdateProductUseCase,
        private readonly deleteProduct: DeleteProductUseCase,
    ) {}

    @Get()
    @RequirePermission('product:read')
    async list(
        @Query(new ZodPipe(listProductsQuerySchema)) query: ListProductsQuery,
    ): Promise<WithMetadata<ProductListItemDto[]>> {
        const { items, total } = await this.listProducts.execute(query);
        return withMetadata(
            items.map(presentProductListItem),
            paginationMetadata({
                page: query.page,
                perPage: query.perPage,
                total,
            }),
        );
    }

    @Get(':id')
    @RequirePermission('product:read')
    async get(@Param('id') id: string): Promise<ProductDto> {
        return presentProduct(await this.getProduct.execute(id));
    }

    @Post()
    @RequirePermission('product:create')
    async create(
        @Body(new ZodPipe(createProductInputSchema)) body: CreateProductInput,
    ): Promise<ProductDto> {
        return presentProduct(await this.createProduct.execute(body));
    }

    /** Termasuk menerbitkan (`status: active`) dan mengarsipkan (`status: archived`). */
    @Patch(':id')
    @RequirePermission('product:update')
    async update(
        @Param('id') id: string,
        @Body(new ZodPipe(updateProductInputSchema)) body: UpdateProductInput,
    ): Promise<ProductDto> {
        return presentProduct(await this.updateProduct.execute(id, body));
    }

    @Delete(':id')
    @HttpCode(204)
    @RequirePermission('product:delete')
    remove(@Param('id') id: string): Promise<void> {
        return this.deleteProduct.execute(id);
    }
}
