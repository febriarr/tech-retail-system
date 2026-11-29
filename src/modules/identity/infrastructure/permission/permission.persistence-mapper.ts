import { Permission } from '../../domain/permission/permission.js';
import type { permission } from './permission.schema.js';

type PermissionRow = typeof permission.$inferSelect;

export class PermissionPersistenceMapper {
    static toDomain(row: PermissionRow): Permission {
        return Permission.restore({
            key: row.key,
            description: row.description,
            group: row.group,
            isSystem: row.isSystem,
            active: row.active,
            createdAt: row.createdAt,
        });
    }

    static toRow(entity: Permission): typeof permission.$inferInsert {
        return {
            key: entity.key,
            description: entity.description,
            group: entity.group,
            isSystem: entity.isSystem,
            active: entity.active,
            createdAt: entity.createdAt,
        };
    }
}
