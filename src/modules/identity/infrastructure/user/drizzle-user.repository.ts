import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DbContext } from '../../../transaction/index.js';
import { User } from '../../domain/user/user.js';
import { UserRepository } from '../../domain/user/user.repository.js';
import { user } from '../auth/auth.schema.js';
import { UserPersistenceMapper } from './user.persistence-mapper.js';

@Injectable()
export class DrizzleUserRepository extends UserRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findById(id: string): Promise<User | null> {
        const rows = await this.context.db
            .select()
            .from(user)
            .where(eq(user.id, id));
        return rows[0] ? UserPersistenceMapper.toDomain(rows[0]) : null;
    }

    async findByEmail(email: string): Promise<User | null> {
        const rows = await this.context.db
            .select()
            .from(user)
            .where(eq(user.email, User.normalizeEmail(email)));
        return rows[0] ? UserPersistenceMapper.toDomain(rows[0]) : null;
    }

    async save(entity: User): Promise<void> {
        await this.context.db
            .update(user)
            .set({ companyRole: entity.rawCompanyRole })
            .where(eq(user.id, entity.id));
    }
}
