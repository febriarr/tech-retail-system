/** API publik modul identity untuk modul lain. Jangan impor file internal modul ini langsung. */
export { IdentityModule } from './identity.module.js';
export { CompanyOnly } from './presentation/access/company-only.decorator.js';
export { RequirePermission } from './presentation/access/require-permission.decorator.js';
export { TenantScoped } from './presentation/access/tenant-scoped.decorator.js';
export type { AuthUser } from './presentation/request/auth-user.type.js';
export { CurrentUser } from './presentation/request/current-user.decorator.js';
export { TenantRunner } from './infrastructure/tenant/tenant-runner.js';
export type { TenantStore } from './application/tenant/tenant-store.js';
export { outletIdColumn } from './infrastructure/tenant/tenant-column.js';
