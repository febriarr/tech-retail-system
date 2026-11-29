import { AttributeNotFoundError } from '../../domain/attribute/attribute.errors.js';
import type { AttributeQuery, AttributeView } from './attribute.query.js';

/** Hasil akhir setiap perubahan atribut: atribut lengkap dengan nilainya, seperti yang tersimpan. */
export async function readAttribute(
    query: AttributeQuery,
    id: string,
): Promise<AttributeView> {
    const view = await query.findById(id);
    if (!view) throw new AttributeNotFoundError();
    return view;
}
