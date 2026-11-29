export interface PermissionDefinition {
    key: string;
    description: string;
    /** Biasanya nama modul. Dipakai frontend untuk mengelompokkan daftar permission. */
    group: string;
}
