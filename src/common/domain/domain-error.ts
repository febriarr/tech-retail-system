import type { ErrorCode } from '../../../shared/index.js';

/**
 * Kategori kegagalan bisnis. Layer domain/application tidak mengenal HTTP; `AppExceptionFilter`
 * (presentation) yang menerjemahkan kategori ini menjadi status HTTP:
 *
 *   not_found 404 · invalid 400 · forbidden 403 · conflict 409 · too_large 413 · unprocessable 422
 */
export type DomainErrorKind =
    | 'not_found'
    | 'invalid'
    | 'forbidden'
    | 'conflict'
    | 'too_large'
    | 'unprocessable';

/**
 * Akar semua error bisnis. Setiap modul membuat turunannya di `domain/<fitur>/*.errors.ts`.
 * `code` harus ada di `shared/errors.ts` (kontrak dengan client).
 */
export abstract class DomainError extends Error {
    constructor(
        readonly code: ErrorCode,
        message: string,
        readonly kind: DomainErrorKind,
        readonly details?: Readonly<Record<string, unknown>>,
    ) {
        super(message);
        this.name = new.target.name;
    }
}
