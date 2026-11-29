import {
    createParamDecorator,
    UnauthorizedException,
    type ExecutionContext,
} from '@nestjs/common';
import type { AuthUser } from './auth-user.type.js';
import type { AuthedRequest } from './authed-request.type.js';

/** Parameter handler: pengguna yang sedang login. */
export const CurrentUser = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext): AuthUser => {
        const user = ctx.switchToHttp().getRequest<AuthedRequest>().user;
        if (!user) throw new UnauthorizedException();
        return user;
    },
);
