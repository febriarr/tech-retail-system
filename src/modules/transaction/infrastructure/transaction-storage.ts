import { AsyncLocalStorage } from 'node:async_hooks';
import type { Tx } from '../../../database/db.js';
import type { AfterCommitHook } from '../application/transaction-manager.js';

/** Satu "bingkai" transaksi: handle drizzle + hook yang menunggu commit. */
export interface TransactionFrame {
    readonly executor: Tx;
    readonly afterCommit: AfterCommitHook[];
}

/** Hanya `DrizzleTransactionManager` yang menulis; `DbContext` yang membaca. */
export const transactionStorage = new AsyncLocalStorage<TransactionFrame>();
