import { Injectable } from '@nestjs/common';
import { BrandNotFoundError } from '../../domain/brand/brand.errors.js';
import { BrandRepository } from '../../domain/brand/brand.repository.js';

@Injectable()
export class DeleteBrandUseCase {
    constructor(private readonly brands: BrandRepository) {}

    async execute(id: string): Promise<void> {
        if (!(await this.brands.findById(id))) throw new BrandNotFoundError();
        await this.brands.delete(id);
    }
}
