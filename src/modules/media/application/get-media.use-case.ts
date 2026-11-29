import { Injectable } from '@nestjs/common';
import { MediaNotFoundError } from '../domain/media.errors.js';
import { MediaRepository } from '../domain/media.repository.js';
import { toMediaItem, type MediaItem } from './media-item.js';
import { MediaUrls } from './media-urls.js';

@Injectable()
export class GetMediaUseCase {
    constructor(
        private readonly media: MediaRepository,
        private readonly urls: MediaUrls,
    ) {}

    async execute(id: string): Promise<MediaItem> {
        const media = await this.media.findById(id);
        if (!media?.isReady) throw new MediaNotFoundError();
        return toMediaItem(media, this.urls.url(media.key));
    }
}
