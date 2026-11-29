import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../../config/env.js';
import { MediaUrls } from '../application/media-urls.js';

/** Domain kustom (CDN di depan bucket R2) + path objek. */
@Injectable()
export class PublicBaseUrlMediaUrls extends MediaUrls {
    private readonly base: string;

    constructor(@Inject(ENV) env: Env) {
        super();
        this.base = env.MEDIA_PUBLIC_BASE_URL.replace(/\/+$/, '');
    }

    url(key: string): string {
        return `${this.base}/${key}`;
    }
}
