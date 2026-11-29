import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import type { PermissionDefinition } from '../../../../common/auth/permission-definition.js';
import { DbContext, TransactionManager } from '../../../transaction/index.js';
import type { Permission } from '../../domain/permission/permission.js';
import { PermissionKeyTakenError } from '../../domain/permission/permission.errors.js';
import { PermissionRepository } from '../../domain/permission/permission.repository.js';
import { PermissionPersistenceMapper } from './permission.persistence-mapper.js';
import { permission } from './permission.schema.js';

@Injectable()
export class DrizzlePermissionRepository extends PermissionRepository {
    constructor(
        private readonly context: DbContext,
        private readonly transactions: TransactionManager,
    ) {
        super();
    }

    async listActive(): Promise<Permission[]> {
        const rows = await this.context.db
            .select()
            .from(permission)
            .where(eq(permission.active, true))
            .orderBy(asc(permission.group), asc(permission.key));
        return rows.map((r) => PermissionPersistenceMapper.toDomain(r));
    }

    async find(key: string): Promise<Permission | null> {
        const rows = await this.context.db
            .select()
            .from(permission)
            .where(eq(permission.key, key));
        return rows[0] ? PermissionPersistenceMapper.toDomain(rows[0]) : null;
    }

    async findActiveKeys(keys: readonly string[]): Promise<string[]> {
        if (keys.length === 0) return [];
        const rows = await this.context.db
            .select({ key: permission.key })
            .from(permission)
            .where(
                and(
                    inArray(permission.key, [...keys]),
                    eq(permission.active, true),
                ),
            );
        return rows.map((r) => r.key);
    }

    async add(entity: Permission): Promise<void> {
        const rows = await this.context.db
            .insert(permission)
            .values(PermissionPersistenceMapper.toRow(entity))
            .onConflictDoNothing()
            .returning({ key: permission.key });
        if (rows.length === 0) throw new PermissionKeyTakenError();
    }

    async delete(key: string): Promise<void> {
        await this.context.db.delete(permission).where(eq(permission.key, key));
    }

    async syncSystem(
        definitions: readonly PermissionDefinition[],
    ): Promise<void> {
        await this.transactions.run(async () => {
            const db = this.context.db;
            if (definitions.length > 0) {
                await db
                    .insert(permission)
                    .values(
                        definitions.map((d) => ({
                            key: d.key,
                            description: d.description,
                            group: d.group,
                            isSystem: true,
                            active: true,
                        })),
                    )
                    .onConflictDoUpdate({
                        target: permission.key,
                        set: {
                            description: sql`excluded.description`,
                            group: sql`excluded."group"`,
                            isSystem: true,
                            active: true,
                        },
                    });
            }
            const stale = and(
                eq(permission.isSystem, true),
                definitions.length > 0
                    ? notInArray(
                          permission.key,
                          definitions.map((d) => d.key),
                      )
                    : undefined,
            );
            await db.update(permission).set({ active: false }).where(stale);
        });
    }
}
