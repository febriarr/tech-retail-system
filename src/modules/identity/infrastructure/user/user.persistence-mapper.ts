import { User } from '../../domain/user/user.js';
import type { user } from '../auth/auth.schema.js';

export class UserPersistenceMapper {
    static toDomain(row: typeof user.$inferSelect): User {
        return User.restore({
            id: row.id,
            name: row.name,
            email: row.email,
            companyRole: row.companyRole,
        });
    }
}
