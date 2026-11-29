import { Injectable } from '@nestjs/common';
import { CategoryNotFoundError } from '../../domain/category/category.errors.js';
import { CategoryRepository } from '../../domain/category/category.repository.js';

@Injectable()
export class DeleteCategoryUseCase {
    constructor(private readonly categories: CategoryRepository) {}

    async execute(id: string): Promise<void> {
        if (!(await this.categories.findById(id))) {
            throw new CategoryNotFoundError();
        }
        await this.categories.delete(id);
    }
}
