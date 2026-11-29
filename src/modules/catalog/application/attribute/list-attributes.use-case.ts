import { Injectable } from '@nestjs/common';
import { AttributeQuery, type AttributeView } from './attribute.query.js';

@Injectable()
export class ListAttributesUseCase {
    constructor(private readonly attributes: AttributeQuery) {}

    execute(): Promise<AttributeView[]> {
        return this.attributes.list();
    }
}
