import type { MediaRefDto } from '../../../../shared/index.js';
import type { MediaView } from '../../media/index.js';

export function presentMediaRef(media: MediaView | null): MediaRefDto | null {
    return media
        ? {
              id: media.id,
              url: media.url,
              width: media.width,
              height: media.height,
          }
        : null;
}
