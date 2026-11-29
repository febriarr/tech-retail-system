/** Bug pemrograman (bukan kesalahan pengguna): konteks tenant dibaca di luar entry point yang membungkusnya. */
export class MissingTenantContextError extends Error {
    constructor() {
        super(
            'TenantContext dibaca di luar konteks tenant (bug: entry point tidak membungkus dengan TenantRunner)',
        );
        this.name = 'MissingTenantContextError';
    }
}
