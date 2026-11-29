/**
 * API publik modul media untuk modul lain. Jangan impor file internal modul ini langsung
 * (dijaga `src/architecture.spec.ts`).
 */
export { MediaModule } from './media.module.js';
export { mediaIdColumn } from './infrastructure/media-column.js';
export { MediaReader, type MediaView } from './application/media-reader.js';
export { MediaNotFoundError } from './domain/media.errors.js';
