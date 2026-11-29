import { Injectable } from '@nestjs/common';
import { AttributeNotFoundError } from '../../domain/attribute/attribute.errors.js';
import { AttributeRepository } from '../../domain/attribute/attribute.repository.js';

@Injectable()
export class DeleteAttributeUseCase {
    constructor(private readonly attributes: AttributeRepository) {}

    async execute(id: string): Promise<void> {
        if (!(await this.attributes.findById(id))) {
            throw new AttributeNotFoundError();
        }
        await this.attributes.delete(id);
    }
}
