import { Global, Module } from '@nestjs/common';
import { TransactionManager } from './application/transaction-manager.js';
import { DbContext } from './infrastructure/db-context.js';
import { DrizzleTransactionManager } from './infrastructure/drizzle-transaction-manager.js';

/**
 * Global: semua modul memakai `TransactionManager` (use case) dan `DbContext` (repository) tanpa
 * meng-import modul ini satu per satu. Bergantung pada `DatabaseModule` (juga global).
 */
@Global()
@Module({
    providers: [
        { provide: TransactionManager, useClass: DrizzleTransactionManager },
        DbContext,
    ],
    exports: [TransactionManager, DbContext],
})
export class TransactionModule {}
