import { Injectable } from '@nestjs/common';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';
import { PermissionCatalog } from './permission-catalog.js';

/** Menyalin katalog permission dari kode ke database (idempoten, aman untuk multi-instance). */
@Injectable()
export class SyncSystemPermissionsUseCase {
    constructor(
        private readonly catalog: PermissionCatalog,
        private readonly permissions: PermissionRepository,
    ) {}

    /** Mengembalikan jumlah permission sistem yang disinkronkan. */
    async execute(): Promise<number> {
        const definitions = this.catalog.all();
        await this.permissions.syncSystem(definitions);
        return definitions.length;
    }
}
