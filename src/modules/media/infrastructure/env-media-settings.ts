import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../../config/env.js';
import { MediaSettings } from '../application/media-settings.js';

@Injectable()
export class EnvMediaSettings extends MediaSettings {
    constructor(@Inject(ENV) private readonly env: Env) {
        super();
    }

    get maxBytes(): number {
        return this.env.MEDIA_MAX_BYTES;
    }
    get pendingTtlMs(): number {
        return this.env.MEDIA_PENDING_TTL_MS;
    }
    get cleanupIntervalMs(): number {
        return this.env.MEDIA_CLEANUP_INTERVAL_MS;
    }
}
