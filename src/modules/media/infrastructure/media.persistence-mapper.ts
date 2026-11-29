import { Media } from '../domain/media.js';
import type { media } from './media.schema.js';

export type MediaRow = typeof media.$inferSelect;

export const MediaPersistenceMapper = {
    toDomain(row: MediaRow): Media {
        return Media.restore({
            id: row.id,
            key: row.key,
            status: row.status,
            contentType: row.contentType,
            sizeBytes: row.sizeBytes,
            width: row.width,
            height: row.height,
            uploadedBy: row.uploadedBy,
            createdAt: row.createdAt,
            confirmedAt: row.confirmedAt,
        });
    },

    toRow(entity: Media): MediaRow {
        return {
            id: entity.id,
            key: entity.key,
            status: entity.status,
            contentType: entity.contentType,
            sizeBytes: entity.sizeBytes,
            width: entity.width,
            height: entity.height,
            uploadedBy: entity.uploadedBy,
            createdAt: entity.createdAt,
            confirmedAt: entity.confirmedAt,
        };
    },
};
