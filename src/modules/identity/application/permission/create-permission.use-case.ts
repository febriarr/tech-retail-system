import { Injectable } from '@nestjs/common';
import type { CreatePermissionInput } from '../../../../../shared/index.js';
import { Permission } from '../../domain/permission/permission.js';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';
import { toPermissionView, type PermissionView } from './permission-view.js';

/** Permission baru dari frontend. Berguna bila ada pengecekan berbasis kunci di UI / modul yang membacanya. */
@Injectable()
export class CreatePermissionUseCase {
    constructor(private readonly permissions: PermissionRepository) {}

    async execute(input: CreatePermissionInput): Promise<PermissionView> {
        const permission = Permission.createCustom(input);
        await this.permissions.add(permission);
        return toPermissionView(permission);
    }
}
