import type { ApiMetadata } from '../../../shared/index.js';

/** Hasil handler yang membawa metadata (mis. paginasi) di samping datanya. */
export interface WithMetadata<T> {
    data: T;
    metadata: ApiMetadata;
}

export function withMetadata<T>(
    data: T,
    metadata: ApiMetadata,
): WithMetadata<T> {
    return { data, metadata };
}

export function hasMetadata<T>(value: unknown): value is WithMetadata<T> {
    return (
        value !== null &&
        typeof value === 'object' &&
        'data' in value &&
        'metadata' in value
    );
}
