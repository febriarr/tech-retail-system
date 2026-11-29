import {
    ArgumentsHost,
    Catch,
    HttpException,
    HttpStatus,
    Logger,
    type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ErrorBody } from '../../../shared/index.js';
import {
    DomainError,
    type DomainErrorKind,
} from '../domain/domain-error.js';
import { AppException } from './app.exception.js';

/** Satu-satunya tempat kategori error domain diterjemahkan ke status HTTP. */
const STATUS_BY_KIND: Record<DomainErrorKind, HttpStatus> = {
    not_found: HttpStatus.NOT_FOUND,
    invalid: HttpStatus.BAD_REQUEST,
    forbidden: HttpStatus.FORBIDDEN,
    conflict: HttpStatus.CONFLICT,
    too_large: HttpStatus.PAYLOAD_TOO_LARGE,
    unprocessable: HttpStatus.UNPROCESSABLE_ENTITY,
};

/** Satu bentuk respons error untuk seluruh API: `{ success: false, error: { code, message, details? } }`. */
@Catch()
export class AppExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(AppExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost): void {
        const res = host.switchToHttp().getResponse<Response>();

        if (exception instanceof DomainError) {
            const body: ErrorBody = {
                success: false,
                error: {
                    code: exception.code,
                    message: exception.message,
                    ...(exception.details
                        ? { details: { ...exception.details } }
                        : {}),
                },
            };
            res.status(STATUS_BY_KIND[exception.kind]).json(body);
            return;
        }

        if (exception instanceof AppException) {
            const body: ErrorBody = {
                success: false,
                error: {
                    code: exception.code,
                    message: exception.message,
                    ...(exception.details
                        ? { details: exception.details }
                        : {}),
                },
            };
            res.status(exception.getStatus()).json(body);
            return;
        }

        if (exception instanceof HttpException) {
            const status = exception.getStatus();
            const body: ErrorBody = {
                success: false,
                error: { code: `HTTP_${status}`, message: exception.message },
            };
            res.status(status).json(body);
            return;
        }

        this.logger.error(
            exception instanceof Error
                ? (exception.stack ?? exception.message)
                : String(exception),
        );
        const body: ErrorBody = {
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'Terjadi kesalahan pada server',
            },
        };
        res.status(500).json(body);
    }
}
