import { Injectable } from '@nestjs/common';
import type { CreateAttributeInput } from '../../../../../shared/index.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';
import { Attribute } from '../../domain/attribute/attribute.js';
import { AttributeQuery, type AttributeView } from './attribute.query.js';
import { readAttribute } from './read-attribute.js';

@Injectable()
export class CreateAttributeUseCase {
    constructor(
        private readonly attributes: AttributeRepository,
        private readonly query: AttributeQuery,
    ) {}

    async execute(input: CreateAttributeInput): Promise<AttributeView> {
        const attribute = Attribute.create(input);
        await this.attributes.add(attribute);
        return readAttribute(this.query, attribute.id);
    }
}
