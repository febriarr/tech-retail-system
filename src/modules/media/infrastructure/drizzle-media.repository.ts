import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, lt } from 'drizzle-orm';
import { PG_FOREIGN_KEY_VIOLATION, pgErrorCode } from '../../../database/db.js';
import { DbContext } from '../../transaction/index.js';
import { MediaInUseError, MediaNotFoundError } from '../domain/media.errors.js';
import type { Media } from '../domain/media.js';
import { MediaRepository, type MediaPage } from '../domain/media.repository.js';
import { MediaPersistenceMapper } from './media.persistence-mapper.js';
import { media } from './media.schema.js';

@Injectable()
export class DrizzleMediaRepository extends MediaRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async add(entity: Media): Promise<void> {
        await this.context.db
            .insert(media)
            .values(MediaPersistenceMapper.toRow(entity));
    }

    async save(entity: Media): Promise<void> {
        const { id, ...columns } = MediaPersistenceMapper.toRow(entity);
        const updated = await this.context.db
            .update(media)
            .set(columns)
            .where(eq(media.id, id))
            .returning({ id: media.id });
        if (updated.length === 0) throw new MediaNotFoundError();
    }

    async findById(id: string): Promise<Media | null> {
        const rows = await this.context.db
            .select()
            .from(media)
            .where(eq(media.id, id));
        return rows[0] ? MediaPersistenceMapper.toDomain(rows[0]) : null;
    }

    async findReadyByIds(ids: readonly string[]): Promise<Media[]> {
        if (ids.length === 0) return [];
        const rows = await this.context.db
            .select()
            .from(media)
            .where(and(inArray(media.id, [...ids]), eq(media.status, 'ready')));
        return rows.map((row) => MediaPersistenceMapper.toDomain(row));
    }

    async listReady(page: {
        limit: number;
        offset: number;
    }): Promise<MediaPage> {
        const where = eq(media.status, 'ready');
        const rows = await this.context.db
            .select()
            .from(media)
            .where(where)
            .orderBy(desc(media.createdAt), desc(media.id))
            .limit(page.limit)
            .offset(page.offset);
        const totals = await this.context.db
            .select({ total: count() })
            .from(media)
            .where(where);
        return {
            items: rows.map((row) => MediaPersistenceMapper.toDomain(row)),
            total: totals[0]?.total ?? 0,
        };
    }

    async delete(id: string): Promise<void> {
        try {
            await this.context.db.delete(media).where(eq(media.id, id));
        } catch (error) {
            if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
                throw new MediaInUseError();
            }
            throw error;
        }
    }

    async deleteStalePending(before: Date): Promise<string[]> {
        const rows = await this.context.db
            .delete(media)
            .where(
                and(eq(media.status, 'pending'), lt(media.createdAt, before)),
            )
            .returning({ key: media.key });
        return rows.map((row) => row.key);
    }
}
