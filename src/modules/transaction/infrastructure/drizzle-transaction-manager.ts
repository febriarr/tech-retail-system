import { Inject, Injectable, Logger } from '@nestjs/common';
import { DB, type Db } from '../../../database/db.js';
import {
    TransactionManager,
    type AfterCommitHook,
    type TransactionOptions,
} from '../application/transaction-manager.js';
import {
    transactionStorage,
    type TransactionFrame,
} from './transaction-storage.js';

@Injectable()
export class DrizzleTransactionManager extends TransactionManager {
    private readonly logger = new Logger(DrizzleTransactionManager.name);

    constructor(@Inject(DB) private readonly root: Db) {
        super();
    }

    get isActive(): boolean {
        return transactionStorage.getStore() !== undefined;
    }

    async run<T>(
        work: () => Promise<T>,
        options: TransactionOptions = {},
    ): Promise<T> {
        const current = transactionStorage.getStore();
        const propagation = options.propagation ?? 'required';

        if (current && propagation === 'required') return work();
        if (current && propagation === 'nested') {
            return this.savepoint(current, work);
        }
        return this.begin(work, options);
    }

    afterCommit(hook: AfterCommitHook): void {
        const current = transactionStorage.getStore();
        if (current) {
            current.afterCommit.push(hook);
            return;
        }
        void this.runHooks([hook]);
    }

    /** Transaksi baru (koneksi baru dari pool); hook dijalankan setelah commit. */
    private async begin<T>(
        work: () => Promise<T>,
        options: TransactionOptions,
    ): Promise<T> {
        const hooks: AfterCommitHook[] = [];
        const result = await this.root.transaction(
            (tx) =>
                transactionStorage.run(
                    { executor: tx, afterCommit: hooks },
                    work,
                ),
            options.isolationLevel
                ? { isolationLevel: options.isolationLevel }
                : undefined,
        );
        await this.runHooks(hooks);
        return result;
    }

    /** Savepoint: hook milik blok yang gagal dibuang, milik blok yang berhasil dititipkan ke induk. */
    private savepoint<T>(
        parent: TransactionFrame,
        work: () => Promise<T>,
    ): Promise<T> {
        return parent.executor.transaction(async (nested) => {
            const hooks: AfterCommitHook[] = [];
            const result = await transactionStorage.run(
                { executor: nested, afterCommit: hooks },
                work,
            );
            parent.afterCommit.push(...hooks);
            return result;
        });
    }

    private async runHooks(hooks: readonly AfterCommitHook[]): Promise<void> {
        for (const hook of hooks) {
            try {
                await hook();
            } catch (error) {
                this.logger.error(
                    `Hook afterCommit gagal: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
                );
            }
        }
    }
}
