import type { Media } from '../domain/media.js';

/** Bentuk media untuk ditampilkan (read model): sudah lengkap dengan URL publik, hanya untuk media `ready`. */
export interface MediaItem {
    id: string;
    url: string;
    contentType: string;
    sizeBytes: number;
    width: number;
    height: number;
    createdAt: Date;
}

export function toMediaItem(media: Media, url: string): MediaItem {
    return {
        id: media.id,
        url,
        contentType: media.contentType,
        sizeBytes: media.sizeBytes,
        width: media.width ?? 0,
        height: media.height ?? 0,
        createdAt: media.createdAt,
    };
}
