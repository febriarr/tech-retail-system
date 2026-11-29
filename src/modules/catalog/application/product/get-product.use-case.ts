import { Injectable } from '@nestjs/common';
import { MediaReader } from '../../../media/index.js';
import { ProductQuery } from './product.query.js';
import { readProduct, type ProductView } from './product-view.js';

@Injectable()
export class GetProductUseCase {
    constructor(
        private readonly products: ProductQuery,
        private readonly media: MediaReader,
    ) {}

    execute(id: string): Promise<ProductView> {
        return readProduct(this.products, this.media, id);
    }
}
