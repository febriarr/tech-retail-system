import { Injectable } from '@nestjs/common';
import { MediaReader } from '../../../media/index.js';
import { BrandQuery } from './brand.query.js';
import { toBrandView, type BrandView } from './brand-view.js';

@Injectable()
export class ListBrandsUseCase {
    constructor(
        private readonly brands: BrandQuery,
        private readonly media: MediaReader,
    ) {}

    async execute(): Promise<BrandView[]> {
        const records = await this.brands.list();
        const logos = await this.media.findByIds(records.map((r) => r.logoId));
        return records.map((r) => toBrandView(r, logos));
    }
}
