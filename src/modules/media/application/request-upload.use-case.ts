import { Injectable } from '@nestjs/common';
import { MEDIA_CACHE_CONTROL } from '../domain/media-key.js';
import { Media } from '../domain/media.js';
import { MediaRepository } from '../domain/media.repository.js';
import { MediaSettings } from './media-settings.js';
import { ObjectStorage } from './object-storage.js';

export const UPLOAD_TICKET_TTL_SECONDS = 10 * 60;

export interface RequestUploadCommand {
    sizeBytes: number;
    userId: string;
}

export interface UploadTicket {
    id: string;
    upload: {
        url: string;
        method: 'PUT';
        headers: Record<string, string>;
    };
    expiresInSeconds: number;
    maxBytes: number;
}

/**
 * Langkah 1 alur upload: baris `pending` + presigned PUT. Client mengompres ke WebP lalu PUT langsung ke R2
 * (backend tidak memikul trafik berkas). Langkah 2: `ConfirmUploadUseCase`.
 */
@Injectable()
export class RequestUploadUseCase {
    constructor(
        private readonly media: MediaRepository,
        private readonly storage: ObjectStorage,
        private readonly settings: MediaSettings,
    ) {}

    async execute(command: RequestUploadCommand): Promise<UploadTicket> {
        const media = Media.requestUpload({
            uploadedBy: command.userId,
            sizeBytes: command.sizeBytes,
            maxBytes: this.settings.maxBytes,
        });
        await this.media.add(media);
        const put = await this.storage.presignPut({
            key: media.key,
            contentType: media.contentType,
            cacheControl: MEDIA_CACHE_CONTROL,
            expiresInSeconds: UPLOAD_TICKET_TTL_SECONDS,
        });
        return {
            id: media.id,
            upload: { url: put.url, method: 'PUT', headers: put.headers },
            expiresInSeconds: UPLOAD_TICKET_TTL_SECONDS,
            maxBytes: this.settings.maxBytes,
        };
    }
}
