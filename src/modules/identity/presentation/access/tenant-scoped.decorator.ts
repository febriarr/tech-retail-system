import { applyDecorators, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../tenant/tenant.guard.js';

/** Rute per-outlet: wajib header `X-Tenant-Id`, akses diverifikasi, konteks tenant tersedia. Tanpa cek permission. */
export const TenantScoped = () => applyDecorators(UseGuards(TenantGuard));
