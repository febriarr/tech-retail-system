import { Injectable, Module } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ENV } from '../src/config/env.js';
import { DatabaseModule } from '../src/database/database.module.js';
import { EnvModule } from '../src/config/env.module.js';
import {
    DbContext,
    TransactionManager,
    TransactionModule,
} from '../src/modules/transaction/index.js';
import { sql } from 'drizzle-orm';
import { provisionDatabase } from './support/provision-database.js';
import { testEnv } from './support/test-env.js';

const dbUrl = new URL(testEnv.DATABASE_URL);
dbUrl.pathname = '/erp_test_tx';
const env = { ...testEnv, DATABASE_URL: dbUrl.toString() };

/** Dua "repository" milik modul berbeda: keduanya tidak pernah menerima `tx`. */
@Injectable()
class StockRepository {
    constructor(private readonly context: DbContext) {}
    async add(sku: string): Promise<void> {
        await this.context.db.execute(
            sql`insert into tx_stock (sku) values (${sku})`,
        );
    }
}

@Injectable()
class SalesRepository {
    constructor(private readonly context: DbContext) {}
    async add(code: string): Promise<void> {
        await this.context.db.execute(
            sql`insert into tx_sales (code) values (${code})`,
        );
    }
}

@Module({ providers: [StockRepository], exports: [StockRepository] })
class StockTestModule {}

@Module({ providers: [SalesRepository], exports: [SalesRepository] })
class SalesTestModule {}

describe('TransactionManager (e2e)', () => {
    let moduleRef: TestingModule;
    let tx: TransactionManager;
    let stock: StockRepository;
    let sales: SalesRepository;
    const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 2 });

    const count = async (table: 'tx_stock' | 'tx_sales'): Promise<number> => {
        const res = await pool.query(`select count(*)::int as n from ${table}`);
        return (res.rows[0] as { n: number }).n;
    };

    beforeAll(async () => {
        await provisionDatabase(env.DATABASE_URL);
        await pool.query('create table tx_stock (sku text primary key)');
        await pool.query('create table tx_sales (code text primary key)');
        moduleRef = await Test.createTestingModule({
            imports: [
                EnvModule,
                DatabaseModule,
                TransactionModule,
                StockTestModule,
                SalesTestModule,
            ],
        })
            .overrideProvider(ENV)
            .useValue(env)
            .compile();
        await moduleRef.init();
        tx = moduleRef.get(TransactionManager);
        stock = moduleRef.get(StockRepository);
        sales = moduleRef.get(SalesRepository);
    });

    afterAll(async () => {
        await moduleRef.close();
        await pool.end();
    });

    beforeEach(async () => {
        await pool.query('truncate tx_stock, tx_sales');
    });

    it('commit: dua repository modul berbeda berbagi satu transaksi tanpa parameter tx', async () => {
        await tx.run(async () => {
            await sales.add('S-1');
            await stock.add('SKU-1');
        });
        expect(await count('tx_sales')).toBe(1);
        expect(await count('tx_stock')).toBe(1);
    });

    it('rollback: error di tengah membatalkan semua tulisan, errornya dilempar ulang', async () => {
        await expect(
            tx.run(async () => {
                await sales.add('S-1');
                await stock.add('SKU-1');
                throw new Error('gagal');
            }),
        ).rejects.toThrow('gagal');
        expect(await count('tx_sales')).toBe(0);
        expect(await count('tx_stock')).toBe(0);
    });

    it('rollback juga saat database menolak (unique violation)', async () => {
        await expect(
            tx.run(async () => {
                await sales.add('S-1');
                await stock.add('DUP');
                await stock.add('DUP');
            }),
        ).rejects.toThrow();
        expect(await count('tx_sales')).toBe(0);
    });

    it('di luar run, tulisan langsung commit (tanpa transaksi)', async () => {
        expect(tx.isActive).toBe(false);
        await sales.add('S-1');
        expect(await count('tx_sales')).toBe(1);
    });

    it('required: run di dalam run bergabung; error di dalam membatalkan keduanya', async () => {
        await expect(
            tx.run(async () => {
                await sales.add('S-1');
                await tx.run(async () => {
                    expect(tx.isActive).toBe(true);
                    await stock.add('SKU-1');
                });
                throw new Error('gagal di luar');
            }),
        ).rejects.toThrow('gagal di luar');
        expect(await count('tx_sales')).toBe(0);
        expect(await count('tx_stock')).toBe(0);
    });

    it('nested (savepoint): error ditangkap pemanggil, hanya blok dalam yang dibatalkan', async () => {
        await tx.run(async () => {
            await sales.add('S-1');
            await tx
                .run(
                    async () => {
                        await stock.add('SKU-1');
                        throw new Error('gagal di dalam');
                    },
                    { propagation: 'nested' },
                )
                .catch(() => undefined);
            await stock.add('SKU-2');
        });
        expect(await count('tx_sales')).toBe(1);
        const rows = await pool.query('select sku from tx_stock');
        expect(rows.rows).toEqual([{ sku: 'SKU-2' }]);
    });

    it('requiresNew: tetap commit walau transaksi luar rollback', async () => {
        await expect(
            tx.run(async () => {
                await sales.add('S-1');
                await tx.run(() => stock.add('AUDIT-1'), {
                    propagation: 'requiresNew',
                });
                throw new Error('gagal');
            }),
        ).rejects.toThrow('gagal');
        expect(await count('tx_sales')).toBe(0);
        expect(await count('tx_stock')).toBe(1);
    });

    it('nilai kembalian run diteruskan', async () => {
        await expect(tx.run(() => Promise.resolve(42))).resolves.toBe(42);
    });

    it('Promise.all di dalam transaksi tetap satu transaksi', async () => {
        await expect(
            tx.run(async () => {
                await Promise.all([sales.add('S-1'), stock.add('SKU-1')]);
                throw new Error('gagal');
            }),
        ).rejects.toThrow('gagal');
        expect(await count('tx_sales')).toBe(0);
        expect(await count('tx_stock')).toBe(0);
    });

    describe('afterCommit', () => {
        it('dijalankan setelah commit, dan data sudah terlihat dari koneksi lain', async () => {
            let seen = -1;
            await tx.run(async () => {
                await sales.add('S-1');
                tx.afterCommit(async () => {
                    seen = await count('tx_sales');
                });
                expect(seen).toBe(-1);
            });
            expect(seen).toBe(1);
        });

        it('dibuang bila transaksi rollback', async () => {
            let called = false;
            await expect(
                tx.run(async () => {
                    await sales.add('S-1');
                    tx.afterCommit(() => {
                        called = true;
                    });
                    throw new Error('gagal');
                }),
            ).rejects.toThrow();
            expect(called).toBe(false);
        });

        it('hook milik savepoint yang gagal dibuang, yang berhasil ikut commit induk', async () => {
            const calls: string[] = [];
            await tx.run(async () => {
                await tx
                    .run(
                        async () => {
                            tx.afterCommit(() => {
                                calls.push('gagal');
                            });
                            throw new Error('x');
                        },
                        { propagation: 'nested' },
                    )
                    .catch(() => undefined);
                await tx.run(
                    () => {
                        tx.afterCommit(() => {
                            calls.push('berhasil');
                        });
                        return Promise.resolve();
                    },
                    { propagation: 'nested' },
                );
                expect(calls).toEqual([]);
            });
            expect(calls).toEqual(['berhasil']);
        });

        it('error di hook tidak membatalkan hasil yang sudah commit', async () => {
            await tx.run(async () => {
                await sales.add('S-1');
                tx.afterCommit(() => {
                    throw new Error('hook rusak');
                });
            });
            expect(await count('tx_sales')).toBe(1);
        });

        it('tanpa transaksi aktif, hook langsung berjalan', async () => {
            let called = false;
            tx.afterCommit(() => {
                called = true;
            });
            await new Promise((resolve) => setImmediate(resolve));
            expect(called).toBe(true);
        });
    });
});
