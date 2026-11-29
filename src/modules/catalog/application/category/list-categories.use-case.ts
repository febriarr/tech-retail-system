import { Injectable } from '@nestjs/common';
import { MediaReader } from '../../../media/index.js';
import { CategoryQuery } from './category.query.js';
import { toCategoryView, type CategoryView } from './category-view.js';

@Injectable()
export class ListCategoriesUseCase {
    constructor(
        private readonly categories: CategoryQuery,
        private readonly media: MediaReader,
    ) {}

    async execute(): Promise<CategoryView[]> {
        const records = await this.categories.list();
        const images = await this.media.findByIds(
            records.map((r) => r.imageId),
        );
        return records.map((r) => toCategoryView(r, images));
    }
}
