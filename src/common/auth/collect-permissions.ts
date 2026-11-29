import type { PermissionDefinition } from './permission-definition.js';

/** Menggabungkan deklarasi permission semua modul; kunci ganda antar modul adalah bug konfigurasi. */
export function collectPermissions(
    groups: ReadonlyArray<readonly PermissionDefinition[]>,
): PermissionDefinition[] {
    const byKey = new Map<string, PermissionDefinition>();
    for (const group of groups) {
        for (const definition of group) {
            if (byKey.has(definition.key)) {
                throw new Error(
                    `Permission terdaftar ganda: "${definition.key}"`,
                );
            }
            byKey.set(definition.key, definition);
        }
    }
    return [...byKey.values()];
}
