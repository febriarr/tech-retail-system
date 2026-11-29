import { Injectable } from '@nestjs/common';
import { ProductNotFoundError } from '../../domain/product/product.errors.js';
import { ProductRepository } from '../../domain/product/product.repository.js';

@Injectable()
export class DeleteProductUseCase {
    constructor(private readonly products: ProductRepository) {}

    /** Jalur normal menghentikan penjualan adalah `status: archived`; hapus hanya bila belum dipakai data lain. */
    async execute(id: string): Promise<void> {
        if (!(await this.products.findById(id))) throw new ProductNotFoundError();
        await this.products.delete(id);
    }
}
