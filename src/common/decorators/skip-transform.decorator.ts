import { SetMetadata } from '@nestjs/common';

export const SKIP_TRANSFORM_KEY = 'common:skip-transform';

/** Lewati pembungkus `{ success, data }` untuk handler / controller ini (mis. unduh file, stream, webhook). */
export const SkipTransform = () => SetMetadata(SKIP_TRANSFORM_KEY, true);
