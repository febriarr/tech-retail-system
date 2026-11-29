import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception.js';

export class ValidationException extends AppException {
    constructor(issues: readonly { path: string; message: string }[]) {
        super(
            'VALIDATION_FAILED',
            'Data yang dikirim tidak valid',
            HttpStatus.BAD_REQUEST,
            {
                issues,
            },
        );
    }
}
