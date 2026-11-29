import { Injectable } from '@nestjs/common';
import type { CreateBrandInput } from '../../../../../shared/index.js';
import { MediaReader } from '../../../media/index.js';
import { BrandExistsError } from '../../domain/brand/brand.errors.js';
import { BrandRepository } from '../../domain/brand/brand.repository.js';
import { Brand } from '../../domain/brand/brand.js';
import { toBrandView, type BrandView } from './brand-view.js';

@Injectable()
export class CreateBrandUseCase {
    constructor(
        private readonly brands: BrandRepository,
        private readonly media: MediaReader,
    ) {}

    async execute(input: CreateBrandInput): Promise<BrandView> {
        if (await this.brands.slugExists(Brand.slugFor(input.name))) {
            throw new BrandExistsError();
        }
        await this.media.assertReady([input.logoId]);
        const brand = Brand.create(input);
        await this.brands.add(brand);
        return toBrandView(brand, await this.media.findByIds([brand.logoId]));
    }
}
