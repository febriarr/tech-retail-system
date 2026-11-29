import { Injectable } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { collectPermissions } from '../../../../common/auth/collect-permissions.js';
import { MODULE_PERMISSIONS } from '../../../../common/auth/module-permissions.token.js';
import type { PermissionDefinition } from '../../../../common/auth/permission-definition.js';
import { PermissionCatalog } from '../../application/permission/permission-catalog.js';

/**
 * Katalog permission yang dideklarasikan kode. Modul tidak mendaftar sendiri: cukup menyediakan provider
 * `{ provide: MODULE_PERMISSIONS, useValue: X_PERMISSIONS }`, lalu katalog ini menemukannya lewat
 * `DiscoveryService`.
 */
@Injectable()
export class DiscoveryPermissionCatalog extends PermissionCatalog {
    private cache: PermissionDefinition[] | undefined;

    constructor(private readonly discovery: DiscoveryService) {
        super();
    }

    all(): PermissionDefinition[] {
        this.cache ??= collectPermissions(
            this.discovery
                .getProviders()
                .filter((wrapper) => wrapper.token === MODULE_PERMISSIONS)
                .map((wrapper) => wrapper.instance as PermissionDefinition[]),
        );
        return this.cache;
    }
}
