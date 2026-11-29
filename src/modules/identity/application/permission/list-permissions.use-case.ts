import { Injectable } from '@nestjs/common';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';
import { toPermissionView, type PermissionView } from './permission-view.js';

@Injectable()
export class ListPermissionsUseCase {
    constructor(private readonly permissions: PermissionRepository) {}

    async execute(): Promise<PermissionView[]> {
        return (await this.permissions.listActive()).map(toPermissionView);
    }
}
