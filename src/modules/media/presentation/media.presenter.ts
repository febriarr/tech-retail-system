import type { MediaDto, UploadTicketDto } from '../../../../shared/index.js';
import { MEDIA_CONTENT_TYPE } from '../../../../shared/index.js';
import type { MediaItem } from '../application/media-item.js';
import type { UploadTicket } from '../application/request-upload.use-case.js';

export function presentMedia(item: MediaItem): MediaDto {
    return {
        id: item.id,
        url: item.url,
        contentType: MEDIA_CONTENT_TYPE,
        sizeBytes: item.sizeBytes,
        width: item.width,
        height: item.height,
        createdAt: item.createdAt.toISOString(),
    };
}

export function presentUploadTicket(ticket: UploadTicket): UploadTicketDto {
    return {
        id: ticket.id,
        upload: {
            url: ticket.upload.url,
            method: ticket.upload.method,
            headers: ticket.upload.headers,
        },
        expiresInSeconds: ticket.expiresInSeconds,
        maxBytes: ticket.maxBytes,
    };
}
