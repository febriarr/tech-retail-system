import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import {
    PG_FOREIGN_KEY_VIOLATION,
    PG_UNIQUE_VIOLATION,
    pgErrorCode,
    pgUniqueViolation,
} from '../../../../database/db.js';
import { DbContext, TransactionManager } from '../../../transaction/index.js';
import {
    ProductInUseError,
    ProductNotFoundError,
    ProductSlugTakenError,
} from '../../domain/product/product.errors.js';
import type { Product } from '../../domain/product/product.js';
import { ProductRepository } from '../../domain/product/product.repository.js';
import { ProductPersistenceMapper } from './product.persistence-mapper.js';
import { product, productAttribute, productMedia } from './product.schema.js';

@Injectable()
export class DrizzleProductRepository extends ProductRepository {
    constructor(
        private readonly context: DbContext,
        private readonly transactions: TransactionManager,
    ) {
        super();
    }

    async findById(id: string): Promise<Product | null> {
        const rows = await this.context.db
            .select()
            .from(product)
            .where(eq(product.id, id));
        const row = rows[0];
        if (!row) return null;
        const attributes = await this.context.db
            .select({ attributeId: productAttribute.attributeId })
            .from(productAttribute)
            .where(eq(productAttribute.productId, id))
            .orderBy(asc(productAttribute.position));
        const media = await this.context.db
            .select({ mediaId: productMedia.mediaId })
            .from(productMedia)
            .where(eq(productMedia.productId, id))
            .orderBy(asc(productMedia.position));
        return ProductPersistenceMapper.toDomain(
            row,
            attributes.map((a) => a.attributeId),
            media.map((m) => m.mediaId),
        );
    }

    async slugExists(slug: string): Promise<boolean> {
        const rows = await this.context.db
            .select({ id: product.id })
            .from(product)
            .where(eq(product.slug, slug));
        return rows.length > 0;
    }

    async add(entity: Product): Promise<void> {
        try {
            await this.transactions.run(async () => {
                await this.context.db
                    .insert(product)
                    .values(ProductPersistenceMapper.toRow(entity));
                const attributes = ProductPersistenceMapper.toAttributeRows(entity);
                if (attributes.length > 0) {
                    await this.context.db.insert(productAttribute).values(attributes);
                }
                const media = ProductPersistenceMapper.toMediaRows(entity);
                if (media.length > 0) {
                    await this.context.db.insert(productMedia).values(media);
                }
            });
        } catch (error) {
            if (
                pgErrorCode(error) === PG_UNIQUE_VIOLATION &&
                pgUniqueViolation(error).constraint === 'product_slug_unique'
            ) {
                throw new ProductSlugTakenError(entity.slug);
            }
            throw error;
        }
    }

    async save(entity: Product): Promise<void> {
        await this.transactions.run(async () => {
            const { id, slug: _slug, createdAt: _created, ...columns } =
                ProductPersistenceMapper.toRow(entity);
            const updated = await this.context.db
                .update(product)
                .set(columns)
                .where(eq(product.id, id))
                .returning({ id: product.id });
            if (updated.length === 0) throw new ProductNotFoundError();

            const stored = await this.context.db
                .select({ mediaId: productMedia.mediaId })
                .from(productMedia)
                .where(eq(productMedia.productId, id))
                .orderBy(asc(productMedia.position));
            const unchanged =
                stored.length === entity.mediaIds.length &&
                stored.every((m, i) => m.mediaId === entity.mediaIds[i]);
            if (unchanged) return;
            await this.context.db
                .delete(productMedia)
                .where(eq(productMedia.productId, id));
            const media = ProductPersistenceMapper.toMediaRows(entity);
            if (media.length > 0) {
                await this.context.db.insert(productMedia).values(media);
            }
        });
    }

    async delete(id: string): Promise<void> {
        try {
            await this.context.db.delete(product).where(eq(product.id, id));
        } catch (error) {
            if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
                throw new ProductInUseError();
            }
            throw error;
        }
    }
}
