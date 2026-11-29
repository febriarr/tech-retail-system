import { Injectable } from '@nestjs/common';
import type { CreateCategoryInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { CategoryNotFoundError } from '../../domain/category/category.errors.js';
import { CategoryRepository } from '../../domain/category/category.repository.js';
import { Category } from '../../domain/category/category.js';
import { uniqueSlug } from '../../domain/slug.js';
import { toCategoryView, type CategoryView } from './category-view.js';

@Injectable()
export class CreateCategoryUseCase {
    constructor(
        private readonly categories: CategoryRepository,
        private readonly media: MediaReader,
    ) {}

    async execute(input: CreateCategoryInput): Promise<CategoryView> {
        if (input.parentId && !(await this.categories.findById(input.parentId))) {
            throw new CategoryNotFoundError();
        }
        await this.media.assertReady([input.imageId]);
        const slug = await uniqueSlug(Category.slugBase(input.name), (s) =>
            this.categories.slugExists(s),
        );
        const category = Category.create({ ...input, slug });
        await this.categories.add(category);
        return toCategoryView(
            category,
            await this.media.findByIds([category.imageId]),
        );
    }
}
