import { Company } from '../../domain/company/company.js';
import type { company } from './company.schema.js';

export class CompanyPersistenceMapper {
    static toDomain(row: typeof company.$inferSelect): Company {
        return Company.restore({
            name: row.name,
            ownerUserId: row.ownerUserId,
            createdAt: row.createdAt,
        });
    }
}
