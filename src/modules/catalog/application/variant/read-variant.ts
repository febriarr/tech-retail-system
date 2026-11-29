import type { MediaReader } from '../../../media/index.js';
import { VariantNotFoundError } from '../../domain/variant/variant.errors.js';
import type { VariantQuery } from './variant.query.js';
import { toVariantView, type VariantView } from './variant-view.js';

/** Hasil akhir setiap perubahan varian: varian lengkap dengan opsi dan gambarnya, seperti yang tersimpan. */
export async function readVariant(
    query: VariantQuery,
    media: MediaReader,
    id: string,
): Promise<VariantView> {
    const record = await query.findById(id);
    if (!record) throw new VariantNotFoundError();
    return toVariantView(record, await media.findByIds([record.imageId]));
}
