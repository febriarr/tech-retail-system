import { DomainError } from '../../../../common/domain/domain-error.js';

export class AttributeNotFoundError extends DomainError {
    constructor() {
        super('ATTRIBUTE_NOT_FOUND', 'Attribute tidak ditemukan', 'not_found');
    }
}

export class AttributeExistsError extends DomainError {
    constructor() {
        super(
            'ATTRIBUTE_EXISTS',
            'Attribute dengan nama itu sudah ada',
            'conflict',
        );
    }
}

export class AttributeValueNotFoundError extends DomainError {
    constructor() {
        super(
            'ATTRIBUTE_VALUE_NOT_FOUND',
            'Attribute value tidak ditemukan',
            'not_found',
        );
    }
}

export class AttributeValueExistsError extends DomainError {
    constructor() {
        super(
            'ATTRIBUTE_VALUE_EXISTS',
            'Attribute value dengan nama itu sudah ada',
            'conflict',
        );
    }
}

export class AttributeInUseError extends DomainError {
    constructor() {
        super(
            'ATTRIBUTE_IN_USE',
            'Attribute atau nilainya masih digunakan product/variant',
            'conflict',
        );
    }
}
