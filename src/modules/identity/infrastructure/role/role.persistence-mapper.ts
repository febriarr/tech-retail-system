import { Role } from '../../domain/role/role.js';
import type { role } from './role.schema.js';

type RoleRow = typeof role.$inferSelect;

export class RolePersistenceMapper {
    static toDomain(row: RoleRow, permissionKeys: readonly string[]): Role {
        return Role.restore({
            id: row.id,
            key: row.key,
            name: row.name,
            description: row.description,
            permissionKeys: [...permissionKeys],
        });
    }

    static toRow(entity: Role): typeof role.$inferInsert {
        return {
            id: entity.id,
            key: entity.key,
            name: entity.name,
            description: entity.description,
        };
    }
}
