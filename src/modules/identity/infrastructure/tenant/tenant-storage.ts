import { AsyncLocalStorage } from 'node:async_hooks';
import type { TenantStore } from '../../application/tenant/tenant-store.js';

/** Penyimpanan konteks per eksekusi async. Hanya `TenantRunner` yang menulis, `TenantContext` yang membaca. */
export const tenantStorage = new AsyncLocalStorage<TenantStore>();
