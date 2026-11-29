import { describe, expect, it } from 'vitest';
import { MissingTenantContextError } from '../../../../common/tenant/missing-tenant-context.error.js';
import { PermissionSet } from '../../domain/access/permission-set.js';
import { TenantContext } from './tenant-context.js';
import { TenantRunner } from './tenant-runner.js';
import type { TenantStore } from '../../application/tenant/tenant-store.js';

const store = (outletId: string): TenantStore => ({
    outletId,
    outletSlug: outletId,
    outletName: outletId,
    userId: 'u1',
    role: null,
    companyRole: 'owner',
    viaCompany: true,
    permissions: PermissionSet.all(),
});

describe('TenantContext', () => {
    it('melempar di luar konteks (bug entry point)', () => {
        expect(() => TenantContext.outletId).toThrow(MissingTenantContextError);
        expect(TenantContext.tryCurrent()).toBeUndefined();
    });

    it('terisolasi antar eksekusi async yang berjalan bersamaan', async () => {
        const runner = new TenantRunner();
        const read = (id: string, delayMs: number) =>
            runner.run(store(id), async () => {
                await new Promise((r) => setTimeout(r, delayMs));
                return TenantContext.outletId;
            });
        const [a, b] = await Promise.all([read('A', 20), read('B', 1)]);
        expect([a, b]).toEqual(['A', 'B']);
        expect(TenantContext.tryCurrent()).toBeUndefined();
    });
});
