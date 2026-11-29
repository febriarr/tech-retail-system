import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../../../shared/index.js';

export class AppException extends HttpException {
    constructor(
        readonly code: ErrorCode,
        message: string,
        status: HttpStatus,
        readonly details?: Readonly<Record<string, unknown>>,
    ) {
        super({ code, message, details }, status);
    }
}
