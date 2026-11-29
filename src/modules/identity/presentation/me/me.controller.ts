import { Controller, Get } from '@nestjs/common';
import type { MeDto } from '../../../../../shared/index.js';
import { GetMeUseCase } from '../../application/me/get-me.use-case.js';
import { CurrentUser } from '../request/current-user.decorator.js';
import type { AuthUser } from '../request/auth-user.type.js';

@Controller('me')
export class MeController {
    constructor(private readonly getMe: GetMeUseCase) {}

    @Get()
    get(@CurrentUser() user: AuthUser): Promise<MeDto> {
        return this.getMe.execute(user);
    }
}
