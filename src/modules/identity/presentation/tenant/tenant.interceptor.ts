import {
    Injectable,
    type CallHandler,
    type ExecutionContext,
    type NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { TenantRunner } from '../../infrastructure/tenant/tenant-runner.js';
import type { AuthedRequest } from '../request/authed-request.type.js';

/** Menjalankan handler di dalam konteks tenant bila guard sudah menentukan outlet. Dipasang global. */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
    constructor(private readonly runner: TenantRunner) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<unknown> {
        const tenant = context
            .switchToHttp()
            .getRequest<AuthedRequest>().tenant;
        if (!tenant) return next.handle();
        return new Observable((subscriber) => {
            const subscription = this.runner.run(tenant, () =>
                next.handle().subscribe(subscriber),
            );
            return () => subscription.unsubscribe();
        });
    }
}
