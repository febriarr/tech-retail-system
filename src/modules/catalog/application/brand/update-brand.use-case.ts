import { Injectable } from '@nestjs/common';
import type { UpdateBrandInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import {
    BrandExistsError,
    BrandNotFoundError,
} from '../../domain/brand/brand.errors.js';
import { BrandRepository } from '../../domain/brand/brand.repository.js';
import { Brand } from '../../domain/brand/brand.js';
import { toBrandView, type BrandView } from './brand-view.js';

@Injectable()
export class UpdateBrandUseCase {
    constructor(
        private readonly brands: BrandRepository,
        private readonly media: MediaReader,
    ) {}

    async execute(id: string, input: UpdateBrandInput): Promise<BrandView> {
        const brand = await this.brands.findById(id);
        if (!brand) throw new BrandNotFoundError();
        if (
            input.name !== undefined &&
            brand.willChangeSlug(input.name) &&
            (await this.brands.slugExists(Brand.slugFor(input.name)))
        ) {
            throw new BrandExistsError();
        }
        await this.media.assertReady([input.logoId]);
        brand.edit(input);
        await this.brands.save(brand);
        return toBrandView(brand, await this.media.findByIds([brand.logoId]));
    }
}
