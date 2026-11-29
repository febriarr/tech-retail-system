import { Injectable } from '@nestjs/common';
import { MediaNotFoundError } from '../domain/media.errors.js';
import { MediaRepository } from '../domain/media.repository.js';
import { MediaUrls } from './media-urls.js';

/** Bentuk media untuk modul lain: cukup untuk menampilkan gambar. */
export interface MediaView {
    id: string;
    url: string;
    width: number;
    height: number;
}

/**
 * API baca modul media untuk modul lain (diekspor lewat `index.ts`). Modul lain menyimpan `mediaIdColumn` lalu
 * memanggil ini satu kali per daftar (batch), tanpa mengimpor schema media dan tanpa N+1 query.
 */
@Injectable()
export class MediaReader {
    constructor(
        private readonly media: MediaRepository,
        private readonly urls: MediaUrls,
    ) {}

    /** Hanya media `ready`; id yang tidak ada / belum dikonfirmasi tidak muncul di hasil. null/undefined diabaikan. */
    async findByIds(
        ids: ReadonlyArray<string | null | undefined>,
    ): Promise<Map<string, MediaView>> {
        const unique = [
            ...new Set(ids.filter((id): id is string => typeof id === 'string')),
        ];
        const found = await this.media.findReadyByIds(unique);
        return new Map(
            found.map((m) => [
                m.id,
                {
                    id: m.id,
                    url: this.urls.url(m.key),
                    width: m.width ?? 0,
                    height: m.height ?? 0,
                },
            ]),
        );
    }

    /** Melempar `MediaNotFoundError` bila ada id yang tidak ada / belum dikonfirmasi. null/undefined diabaikan. */
    async assertReady(
        ids: ReadonlyArray<string | null | undefined>,
    ): Promise<void> {
        const wanted = new Set(
            ids.filter((id): id is string => typeof id === 'string'),
        );
        if (wanted.size === 0) return;
        const found = await this.media.findReadyByIds([...wanted]);
        if (found.length !== wanted.size) throw new MediaNotFoundError();
    }
}
