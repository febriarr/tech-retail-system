import { Injectable } from '@nestjs/common';
import { MediaRepository } from '../domain/media.repository.js';
import { toMediaItem, type MediaItem } from './media-item.js';
import { MediaUrls } from './media-urls.js';

export interface ListMediaQuery {
    page: number;
    perPage: number;
}

@Injectable()
export class ListMediaUseCase {
    constructor(
        private readonly media: MediaRepository,
        private readonly urls: MediaUrls,
    ) {}

    async execute(
        query: ListMediaQuery,
    ): Promise<{ items: MediaItem[]; total: number }> {
        const { items, total } = await this.media.listReady({
            limit: query.perPage,
            offset: (query.page - 1) * query.perPage,
        });
        return {
            items: items.map((m) => toMediaItem(m, this.urls.url(m.key))),
            total,
        };
    }
}
