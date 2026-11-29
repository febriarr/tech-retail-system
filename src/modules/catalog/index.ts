/**
 * API publik modul catalog untuk modul lain. Jangan impor file internal modul ini langsung
 * (dijaga `src/architecture.spec.ts`).
 */
export { CatalogModule } from './catalog.module.js';
export {
    CatalogReader,
    type SellableVariant,
} from './application/catalog-reader.js';
export { variantIdColumn } from './infrastructure/variant/variant-column.js';
