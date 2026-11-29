import { Injectable } from '@nestjs/common';
import { MediaInvalidError, MediaNotFoundError, MediaNotUploadedError } from '../domain/media.errors.js';
import type { Media } from '../domain/media.js';
import { MediaRepository } from '../domain/media.repository.js';
import { WEBP_HEADER_BYTES, parseWebpHeader } from '../domain/webp-header.js';
import { toMediaItem, type MediaItem } from './media-item.js';
import { MediaSettings } from './media-settings.js';
import { MediaUrls } from './media-urls.js';
import { ObjectStorage } from './object-storage.js';

export interface ConfirmUploadCommand {
    id: string;
    userId: string;
}

/**
 * Langkah 2: server memeriksa objek di R2 (ukuran, tipe, header WebP asli) sebelum media dianggap `ready`.
 * Presigned PUT tidak bisa membatasi ukuran, jadi pemeriksaan ini adalah penjaga sebenarnya.
 * Idempoten: mengonfirmasi media yang sudah `ready` mengembalikan datanya lagi.
 */
@Injectable()
export class ConfirmUploadUseCase {
    constructor(
        private readonly media: MediaRepository,
        private readonly storage: ObjectStorage,
        private readonly urls: MediaUrls,
        private readonly settings: MediaSettings,
    ) {}

    async execute(command: ConfirmUploadCommand): Promise<MediaItem> {
        const media = await this.media.findById(command.id);
        // Pengguna lain tidak boleh tahu id ini ada.
        if (!media?.isUploadedBy(command.userId)) throw new MediaNotFoundError();
        if (media.isReady) return this.toItem(media);

        const head = await this.storage.head(media.key);
        if (!head) throw new MediaNotUploadedError();

        const problem = media.checkStoredObject(head, this.settings.maxBytes);
        if (problem) {
            await this.discard(media);
            throw problem;
        }

        const start = await this.storage.readStart(media.key, WEBP_HEADER_BYTES);
        const size = parseWebpHeader(start, head.sizeBytes);
        if (!size) {
            await this.discard(media);
            throw new MediaInvalidError('webp-header');
        }

        media.markReady({
            sizeBytes: head.sizeBytes,
            width: size.width,
            height: size.height,
        });
        await this.media.save(media);
        return this.toItem(media);
    }

    /** Berkas tidak sah: hapus objek lalu barisnya, supaya tidak ada sampah di R2 maupun di database. */
    private async discard(media: Media): Promise<void> {
        await this.storage.delete(media.key);
        await this.media.delete(media.id);
    }

    private toItem(media: Media): MediaItem {
        return toMediaItem(media, this.urls.url(media.key));
    }
}
