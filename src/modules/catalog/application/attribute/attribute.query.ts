export interface AttributeView {
    id: string;
    name: string;
    values: Array<{ id: string; value: string; position: number }>;
}

/** Sisi baca atribut. Nilai berurutan `position, value`. */
export abstract class AttributeQuery {
    /** Berurutan menurut nama. */
    abstract list(): Promise<AttributeView[]>;

    abstract findById(id: string): Promise<AttributeView | null>;
}
