import {
    CUSTOM_PERMISSION_GROUP,
    PERMISSION_KEY_PATTERN,
} from '../../../shared/index.js';
import type { PermissionDefinition } from './permission-definition.js';

/**
 * Menyusun definisi permission sebuah modul. Contoh:
 *
 *   export const SALES_PERMISSIONS = definePermissions('sales', {
 *       'sale:create': 'Membuat penjualan',
 *       'sale:void': 'Membatalkan penjualan',
 *   });
 */
export function definePermissions(
    group: string,
    entries: Readonly<Record<string, string>>,
): PermissionDefinition[] {
    if (group === CUSTOM_PERMISSION_GROUP) {
        throw new Error(
            `Grup "${group}" dicadangkan untuk permission dari frontend`,
        );
    }
    return Object.entries(entries).map(([key, description]) => {
        if (!PERMISSION_KEY_PATTERN.test(key)) {
            throw new Error(
                `Kunci permission tidak valid: "${key}" (pakai "resource:action")`,
            );
        }
        return { key, description, group };
    });
}
