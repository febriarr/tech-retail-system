import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import type { Role } from '../../domain/role/role.js';
import { RoleKeyTakenError } from '../../domain/role/role.errors.js';
import { RoleRepository } from '../../domain/role/role.repository.js';
import { permission } from '../permission/permission.schema.js';
import { RolePersistenceMapper } from './role.persistence-mapper.js';
import { role, rolePermission } from './role.schema.js';

@Injectable()
export class DrizzleRoleRepository extends RoleRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findById(id: string): Promise<Role | null> {
        return (await this.list()).find((r) => r.id === id) ?? null;
    }

    async findByKey(key: string): Promise<Role | null> {
        return (await this.list()).find((r) => r.key === key) ?? null;
    }

    async list(): Promise<Role[]> {
        const db = this.context.db;
        const rows = await db.select().from(role).orderBy(asc(role.name));
        if (rows.length === 0) return [];
        const links = await db
            .select({
                roleId: rolePermission.roleId,
                key: rolePermission.permissionKey,
            })
            .from(rolePermission)
            .innerJoin(
                permission,
                eq(permission.key, rolePermission.permissionKey),
            )
            .where(eq(permission.active, true))
            .orderBy(asc(rolePermission.permissionKey));
        return rows.map((row) =>
            RolePersistenceMapper.toDomain(
                row,
                links.filter((l) => l.roleId === row.id).map((l) => l.key),
            ),
        );
    }

    async activePermissionKeys(roleKeys: readonly string[]): Promise<string[]> {
        if (roleKeys.length === 0) return [];
        const rows = await this.context.db
            .selectDistinct({ key: rolePermission.permissionKey })
            .from(rolePermission)
            .innerJoin(role, eq(role.id, rolePermission.roleId))
            .innerJoin(
                permission,
                eq(permission.key, rolePermission.permissionKey),
            )
            .where(
                and(
                    inArray(role.key, [...roleKeys]),
                    eq(permission.active, true),
                ),
            );
        return rows.map((r) => r.key);
    }

    async add(entity: Role): Promise<void> {
        const rows = await this.context.db
            .insert(role)
            .values(RolePersistenceMapper.toRow(entity))
            .onConflictDoNothing()
            .returning({ id: role.id });
        if (rows.length === 0) throw new RoleKeyTakenError();
        await this.writeLinks(entity);
    }

    async save(entity: Role): Promise<void> {
        const db = this.context.db;
        await db
            .update(role)
            .set({ name: entity.name, description: entity.description })
            .where(eq(role.id, entity.id));
        if (entity.permissionsChanged) {
            await db
                .delete(rolePermission)
                .where(eq(rolePermission.roleId, entity.id));
            await this.writeLinks(entity);
        }
    }

    async delete(id: string): Promise<void> {
        await this.context.db.delete(role).where(eq(role.id, id));
    }

    private async writeLinks(entity: Role): Promise<void> {
        if (entity.permissionKeys.length === 0) return;
        await this.context.db.insert(rolePermission).values(
            entity.permissionKeys.map((permissionKey) => ({
                roleId: entity.id,
                permissionKey,
            })),
        );
    }
}
