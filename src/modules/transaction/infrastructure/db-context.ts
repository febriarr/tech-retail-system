import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db, type DbExecutor } from '../../../database/db.js';
import { transactionStorage } from './transaction-storage.js';

/**
 * Pintu satu-satunya repository (adapter Drizzle) ke database:
 *
 *   constructor(private readonly context: DbContext) {}
 *   ...
 *   await this.context.db.insert(product).values(row);
 *
 * `db` adalah handle transaksi bila kode berjalan di dalam `TransactionManager.run`, selain itu pool biasa.
 * Karena itu repository tidak pernah menerima parameter `tx`, dan repository modul berbeda otomatis
 * berbagi satu transaksi.
 */
@Injectable()
export class DbContext {
    constructor(@Inject(DB) private readonly root: Db) {}

    get db(): DbExecutor {
        return transactionStorage.getStore()?.executor ?? this.root;
    }
}
