import { Injectable } from '@nestjs/common';
import type { UpdateCategoryInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { CategoryNotFoundError } from '../../domain/category/category.errors.js';
import { CategoryRepository } from '../../domain/category/category.repository.js';
import { toCategoryView, type CategoryView } from './category-view.js';

@Injectable()
export class UpdateCategoryUseCase {
    constructor(
        private readonly categories: CategoryRepository,
        private readonly media: MediaReader,
    ) {}

    async execute(id: string, input: UpdateCategoryInput): Promise<CategoryView> {
        const category = await this.categories.findById(id);
        if (!category) throw new CategoryNotFoundError();

        if (input.parentId !== undefined) {
            if (
                input.parentId &&
                !(await this.categories.findById(input.parentId))
            ) {
                throw new CategoryNotFoundError();
            }
            category.moveTo(input.parentId, await this.categories.findAll());
        }
        await this.media.assertReady([input.imageId]);
        category.edit(input);
        await this.categories.save(category);
        return toCategoryView(
            category,
            await this.media.findByIds([category.imageId]),
        );
    }
}
