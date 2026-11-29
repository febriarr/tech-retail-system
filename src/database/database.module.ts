import {
    Global,
    Inject,
    Module,
    type OnApplicationShutdown,
} from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { ENV, type Env } from '../config/env.js';
import { DB, PG_POOL, type Db } from './db.js';
import * as schema from './schema.js';

@Global()
@Module({
    providers: [
        {
            provide: PG_POOL,
            inject: [ENV],
            useFactory: (env: Env): pg.Pool =>
                new pg.Pool({
                    connectionString: env.DATABASE_URL,
                    max: env.DB_POOL_MAX,
                }),
        },
        {
            provide: DB,
            inject: [PG_POOL],
            useFactory: (pool: pg.Pool): Db => drizzle(pool, { schema }),
        },
    ],
    exports: [DB, PG_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
    constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

    async onApplicationShutdown(): Promise<void> {
        await this.pool.end();
    }
}
