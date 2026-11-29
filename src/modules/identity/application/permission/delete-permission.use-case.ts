import { Injectable } from '@nestjs/common';
import { PermissionNotFoundError } from '../../domain/permission/permission.errors.js';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';

/** Menghapus permission buatan frontend; otomatis tercabut dari semua role. */
@Injectable()
export class DeletePermissionUseCase {
    constructor(private readonly permissions: PermissionRepository) {}

    async execute(key: string): Promise<void> {
        const permission = await this.permissions.find(key);
        if (!permission) throw new PermissionNotFoundError([key]);
        permission.assertDeletable();
        await this.permissions.delete(key);
    }
}
