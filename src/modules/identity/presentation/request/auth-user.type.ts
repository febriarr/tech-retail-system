import type { Auth } from '../../infrastructure/auth/auth.js';

/** Pengguna hasil sesi Better Auth, termasuk field tambahan `companyRole`. */
export type AuthUser = Auth['$Infer']['Session']['user'];
