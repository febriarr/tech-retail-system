import { randomUUID } from 'node:crypto';
import {
    AttributeValueExistsError,
    AttributeValueNotFoundError,
} from './attribute.errors.js';

export interface AttributeValueProps {
    id: string;
    value: string;
    position: number;
}

export interface AttributeProps {
    id: string;
    name: string;
    values: AttributeValueProps[];
}

/**
 * Atribut pembentuk varian (Warna, Kapasitas, ...) beserta nilainya; dipakai bersama oleh seluruh produk.
 * Nilai unik di dalam satu atribut, dan nilai baru selalu diletakkan di urutan paling akhir.
 */
export class Attribute {
    private constructor(private readonly props: AttributeProps) {}

    static create(input: { name: string; values: readonly string[] }): Attribute {
        const attribute = new Attribute({
            id: randomUUID(),
            name: input.name,
            values: [],
        });
        for (const value of input.values) attribute.addValue(value);
        return attribute;
    }

    static restore(props: AttributeProps): Attribute {
        return new Attribute({
            ...props,
            values: props.values.map((v) => ({ ...v })),
        });
    }

    get id(): string {
        return this.props.id;
    }
    get name(): string {
        return this.props.name;
    }
    get values(): readonly Readonly<AttributeValueProps>[] {
        return this.props.values;
    }

    rename(name: string): void {
        this.props.name = name;
    }

    hasValue(valueId: string): boolean {
        return this.props.values.some((v) => v.id === valueId);
    }

    /** Menambah nilai di posisi terakhir. Melempar `AttributeValueExistsError` bila nilainya sudah ada. */
    addValue(value: string): AttributeValueProps {
        this.assertValueFree(value);
        const top = this.props.values.reduce(
            (max, v) => Math.max(max, v.position),
            -1,
        );
        const created = { id: randomUUID(), value, position: top + 1 };
        this.props.values.push(created);
        return created;
    }

    renameValue(valueId: string, value: string): void {
        const current = this.requireValue(valueId);
        this.assertValueFree(value, valueId);
        current.value = value;
    }

    removeValue(valueId: string): void {
        this.requireValue(valueId);
        this.props.values = this.props.values.filter((v) => v.id !== valueId);
    }

    private requireValue(valueId: string): AttributeValueProps {
        const found = this.props.values.find((v) => v.id === valueId);
        if (!found) throw new AttributeValueNotFoundError();
        return found;
    }

    private assertValueFree(value: string, exceptId?: string): void {
        if (this.props.values.some((v) => v.value === value && v.id !== exceptId)) {
            throw new AttributeValueExistsError();
        }
    }
}
