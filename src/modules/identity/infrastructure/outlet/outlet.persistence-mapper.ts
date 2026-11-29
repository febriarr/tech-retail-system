import { Outlet } from '../../domain/outlet/outlet.js';
import type { organization } from '../auth/auth.schema.js';

type OutletRow = typeof organization.$inferSelect;

export class OutletPersistenceMapper {
    static toDomain(row: OutletRow): Outlet {
        return Outlet.restore({
            id: row.id,
            slug: row.slug,
            name: row.name,
            status: Outlet.toStatus(row.status),
            createdAt: row.createdAt,
        });
    }

    static toRow(outlet: Outlet): typeof organization.$inferInsert {
        return {
            id: outlet.id,
            slug: outlet.slug,
            name: outlet.name,
            status: outlet.status,
            createdAt: outlet.createdAt,
        };
    }
}
