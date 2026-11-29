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
    createCategoryInputSchema,
    updateCategoryInputSchema,
    type CategoryDto,
    type CreateCategoryInput,
    type UpdateCategoryInput,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { RequirePermission } from '../../../identity/index.js';
import { CreateCategoryUseCase } from '../../application/category/create-category.use-case.js';
import { DeleteCategoryUseCase } from '../../application/category/delete-category.use-case.js';
import { ListCategoriesUseCase } from '../../application/category/list-categories.use-case.js';
import { UpdateCategoryUseCase } from '../../application/category/update-category.use-case.js';
import { presentCategory } from './category.presenter.js';

@Controller('catalog/categories')
export class CategoryController {
    constructor(
        private readonly listCategories: ListCategoriesUseCase,
        private readonly createCategory: CreateCategoryUseCase,
        private readonly updateCategory: UpdateCategoryUseCase,
        private readonly deleteCategory: DeleteCategoryUseCase,
    ) {}

    @Get()
    @RequirePermission('category:read')
    async list(): Promise<CategoryDto[]> {
        return (await this.listCategories.execute()).map(presentCategory);
    }

    @Post()
    @RequirePermission('category:create')
    async create(
        @Body(new ZodPipe(createCategoryInputSchema)) body: CreateCategoryInput,
    ): Promise<CategoryDto> {
        return presentCategory(await this.createCategory.execute(body));
    }

    @Patch(':id')
    @RequirePermission('category:update')
    async update(
        @Param('id') id: string,
        @Body(new ZodPipe(updateCategoryInputSchema)) body: UpdateCategoryInput,
    ): Promise<CategoryDto> {
        return presentCategory(await this.updateCategory.execute(id, body));
    }

    @Delete(':id')
    @HttpCode(204)
    @RequirePermission('category:delete')
    remove(@Param('id') id: string): Promise<void> {
        return this.deleteCategory.execute(id);
    }
}
