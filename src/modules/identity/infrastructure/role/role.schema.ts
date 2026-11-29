import { relations } from 'drizzle-orm';
import {
    index,
    pgTable,
    primaryKey,
    text,
    timestamp,
} from 'drizzle-orm/pg-core';
import { permission } from '../permission/permission.schema.js';

/**
 * Role buatan frontend (berlaku perusahaan-lebar). Dipakai sebagai role keanggotaan outlet
 * (`member.role` = `role.key`).
 * Role bawaan `owner` / `super_admin` TIDAK disimpan di sini: mereka konstanta kode (`SYSTEM_ROLES`).
 */
export const role = pgTable('role', {
    id: text('id').primaryKey(),
    key: text('key').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export const rolePermission = pgTable(
    'role_permission',
    {
        roleId: text('role_id')
            .notNull()
            .references(() => role.id, { onDelete: 'cascade' }),
        permissionKey: text('permission_key')
            .notNull()
            .references(() => permission.key, { onDelete: 'cascade' }),
    },
    (t) => [
        primaryKey({ columns: [t.roleId, t.permissionKey] }),
        index('role_permission_permission_idx').on(t.permissionKey),
    ],
);

export const roleRelations = relations(role, ({ many }) => ({
    permissions: many(rolePermission),
}));

export const rolePermissionRelations = relations(rolePermission, ({ one }) => ({
    role: one(role, { fields: [rolePermission.roleId], references: [role.id] }),
    permission: one(permission, {
        fields: [rolePermission.permissionKey],
        references: [permission.key],
    }),
}));
