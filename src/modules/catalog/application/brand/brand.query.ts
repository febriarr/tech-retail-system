export interface BrandRecord {
    id: string;
    name: string;
    slug: string;
    logoId: string | null;
}

/** Sisi baca brand. */
export abstract class BrandQuery {
    /** Berurutan menurut nama. */
    abstract list(): Promise<BrandRecord[]>;
}
