import {
  TENANT_HEADER,
  apiSuccessSchema,
  errorBodySchema,
  companyInfoSchema,
  meSchema,
  moduleStatusSchema,
  onlineOutletSchema,
  tenantInfoSchema,
  type ErrorBody,
} from '@shared';
import { z } from 'zod';

/** Error API dengan kode stabil dari backend (lihat shared/errors.ts). */
export class ApiError extends Error {
    constructor(
        readonly status: number,
        readonly code: string,
        message: string,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    /** Outlet aktif. Wajib untuk rute per-outlet; dikirim sebagai header, server memverifikasi akses tiap request. */
    tenantId?: string;
}

/** Memanggil API dan memvalidasi respons dengan skema bersama, jadi client dan server tidak bisa diam-diam berbeda bentuk. */
async function request<S extends z.ZodType>(path: string, schema: S, options: RequestOptions = {}): Promise<z.infer<S>> {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.tenantId) headers[TENANT_HEADER] = options.tenantId;

    const res = await fetch(`/api${path}`, {
        method: options.method ?? 'GET',
        headers,
        credentials: 'same-origin',
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    const json: unknown = await res.json().catch(() => undefined);
    if (!res.ok) {
        const parsed = errorBodySchema.safeParse(json);
        const error: ErrorBody['error'] = parsed.success
            ? parsed.data.error
            : { code: `HTTP_${res.status}`, message: res.statusText };
        throw new ApiError(res.status, error.code, error.message);
    }
    // semua respons sukses dibungkus { success: true, data, metadata? } oleh TransformInterceptor
    return apiSuccessSchema(schema).parse(json).data;
}

export const api = {
    company: () => request('/company', companyInfoSchema),
    me: () => request('/me', meSchema),
    tenant: (tenantId: string) => request('/tenant', tenantInfoSchema, { tenantId }),
    modules: (tenantId: string) => request('/modules', z.array(moduleStatusSchema), { tenantId }),
    /** Fondasi storefront: outlet yang menerima pesanan online (publik). */
    onlineOutlets: () => request('/storefront/outlets', z.array(onlineOutletSchema)),
};
