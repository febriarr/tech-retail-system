import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Post,
    Query,
} from '@nestjs/common';
import {
    listMediaQuerySchema,
    requestUploadInputSchema,
    type ListMediaQuery,
    type MediaDto,
    type RequestUploadInput,
    type UploadTicketDto,
} from '../../../../shared/index.js';
import { paginationMetadata } from '../../../common/api-response/pagination-metadata.js';
import {
    withMetadata,
    type WithMetadata,
} from '../../../common/api-response/with-metadata.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import {
    CurrentUser,
    RequirePermission,
    type AuthUser,
} from '../../identity/index.js';
import { ConfirmUploadUseCase } from '../application/confirm-upload.use-case.js';
import { DeleteMediaUseCase } from '../application/delete-media.use-case.js';
import { GetMediaUseCase } from '../application/get-media.use-case.js';
import { ListMediaUseCase } from '../application/list-media.use-case.js';
import { RequestUploadUseCase } from '../application/request-upload.use-case.js';
import { presentMedia, presentUploadTicket } from './media.presenter.js';

/**
 * Pustaka media company-wide. Dikelola dari dashboard, jadi tetap memakai permission outlet aktif
 * (header `X-Tenant-Id`), tetapi datanya tidak dibatasi per outlet.
 */
@Controller('media')
export class MediaController {
    constructor(
        private readonly requestUpload: RequestUploadUseCase,
        private readonly confirmUpload: ConfirmUploadUseCase,
        private readonly listMedia: ListMediaUseCase,
        private readonly getMedia: GetMediaUseCase,
        private readonly deleteMedia: DeleteMediaUseCase,
    ) {}

    /** Langkah 1: minta tiket upload (presigned PUT ke R2). */
    @Post('uploads')
    @RequirePermission('media:upload')
    async requestUploadTicket(
        @Body(new ZodPipe(requestUploadInputSchema)) body: RequestUploadInput,
        @CurrentUser() user: AuthUser,
    ): Promise<UploadTicketDto> {
        return presentUploadTicket(
            await this.requestUpload.execute({
                sizeBytes: body.sizeBytes,
                userId: user.id,
            }),
        );
    }

    /** Langkah 2: setelah PUT ke R2 selesai, server memverifikasi berkasnya. Aman diulang. */
    @Post(':id/confirm')
    @HttpCode(200)
    @RequirePermission('media:upload')
    async confirm(
        @Param('id') id: string,
        @CurrentUser() user: AuthUser,
    ): Promise<MediaDto> {
        return presentMedia(
            await this.confirmUpload.execute({ id, userId: user.id }),
        );
    }

    @Get()
    @RequirePermission('media:read')
    async list(
        @Query(new ZodPipe(listMediaQuerySchema)) query: ListMediaQuery,
    ): Promise<WithMetadata<MediaDto[]>> {
        const { items, total } = await this.listMedia.execute(query);
        return withMetadata(
            items.map(presentMedia),
            paginationMetadata({
                page: query.page,
                perPage: query.perPage,
                total,
            }),
        );
    }

    @Get(':id')
    @RequirePermission('media:read')
    async get(@Param('id') id: string): Promise<MediaDto> {
        return presentMedia(await this.getMedia.execute(id));
    }

    @Delete(':id')
    @HttpCode(204)
    @RequirePermission('media:delete')
    remove(@Param('id') id: string): Promise<void> {
        return this.deleteMedia.execute(id);
    }
}
