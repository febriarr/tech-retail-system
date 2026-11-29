import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
} from '@nestjs/common';
import {
    attributeValueInputSchema,
    createAttributeInputSchema,
    updateAttributeInputSchema,
    type AttributeDto,
    type AttributeValueInput,
    type CreateAttributeInput,
    type UpdateAttributeInput,
} from '../../../../../shared/index.js';
import { ZodPipe } from '../../../../common/zod.pipe.js';
import { RequirePermission } from '../../../identity/index.js';
import { AddAttributeValueUseCase } from '../../application/attribute/add-attribute-value.use-case.js';
import { CreateAttributeUseCase } from '../../application/attribute/create-attribute.use-case.js';
import { DeleteAttributeUseCase } from '../../application/attribute/delete-attribute.use-case.js';
import { ListAttributesUseCase } from '../../application/attribute/list-attributes.use-case.js';
import { RemoveAttributeValueUseCase } from '../../application/attribute/remove-attribute-value.use-case.js';
import { RenameAttributeValueUseCase } from '../../application/attribute/rename-attribute-value.use-case.js';
import { RenameAttributeUseCase } from '../../application/attribute/rename-attribute.use-case.js';
import { presentAttribute } from './attribute.presenter.js';

@Controller('catalog/attributes')
export class AttributeController {
    constructor(
        private readonly listAttributes: ListAttributesUseCase,
        private readonly createAttribute: CreateAttributeUseCase,
        private readonly renameAttribute: RenameAttributeUseCase,
        private readonly deleteAttribute: DeleteAttributeUseCase,
        private readonly addValue: AddAttributeValueUseCase,
        private readonly renameValue: RenameAttributeValueUseCase,
        private readonly removeValue: RemoveAttributeValueUseCase,
    ) {}

    @Get()
    @RequirePermission('attribute:read')
    async list(): Promise<AttributeDto[]> {
        return (await this.listAttributes.execute()).map(presentAttribute);
    }

    @Post()
    @RequirePermission('attribute:create')
    async create(
        @Body(new ZodPipe(createAttributeInputSchema))
        body: CreateAttributeInput,
    ): Promise<AttributeDto> {
        return presentAttribute(await this.createAttribute.execute(body));
    }

    @Patch(':id')
    @RequirePermission('attribute:update')
    async rename(
        @Param('id') id: string,
        @Body(new ZodPipe(updateAttributeInputSchema))
        body: UpdateAttributeInput,
    ): Promise<AttributeDto> {
        return presentAttribute(await this.renameAttribute.execute(id, body));
    }

    @Delete(':id')
    @HttpCode(204)
    @RequirePermission('attribute:delete')
    remove(@Param('id') id: string): Promise<void> {
        return this.deleteAttribute.execute(id);
    }

    @Post(':id/values')
    @RequirePermission('attribute:create')
    async addAttributeValue(
        @Param('id') id: string,
        @Body(new ZodPipe(attributeValueInputSchema)) body: AttributeValueInput,
    ): Promise<AttributeDto> {
        return presentAttribute(await this.addValue.execute(id, body));
    }

    @Patch(':id/values/:valueId')
    @RequirePermission('attribute:update')
    async renameAttributeValue(
        @Param('id') id: string,
        @Param('valueId') valueId: string,
        @Body(new ZodPipe(attributeValueInputSchema)) body: AttributeValueInput,
    ): Promise<AttributeDto> {
        return presentAttribute(
            await this.renameValue.execute(id, valueId, body),
        );
    }

    @Delete(':id/values/:valueId')
    @HttpCode(204)
    @RequirePermission('attribute:delete')
    removeAttributeValue(
        @Param('id') id: string,
        @Param('valueId') valueId: string,
    ): Promise<void> {
        return this.removeValue.execute(id, valueId);
    }
}
