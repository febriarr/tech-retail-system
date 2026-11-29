import { randomUUID } from 'node:crypto';
import { VariantDimensionsIncompleteError } from './variant.errors.js';
import { combinationKey, type ChosenOption } from './variant-options.js';

export interface VariantProps {
    id: string;
    productId: string;
    sku: string;
    barcode: string | null;
    /** Harga dasar company-wide, rupiah bulat. */
    price: number;
    weightGrams: number;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    imageId: string | null;
    active: boolean;
    position: number;
    /** Satu nilai untuk tiap atribut produk, berurutan sesuai urutan atribut. */
    options: ChosenOption[];
    createdAt: Date;
    updatedAt: Date;
}

export interface VariantPatch {
    sku?: string | undefined;
    barcode?: string | null | undefined;
    price?: number | undefined;
    weightGrams?: number | undefined;
    lengthCm?: number | null | undefined;
    widthCm?: number | null | undefined;
    heightCm?: number | null | undefined;
    imageId?: string | null | undefined;
    active?: boolean | undefined;
}

type Dimension = number | null | undefined;

/** Panjang, lebar, tinggi: isi ketiganya atau kosongkan ketiganya. */
export function assertDimensionsComplete(
    length: Dimension,
    width: Dimension,
    height: Dimension,
): void {
    const filled = [length, width, height].filter(
        (d) => d !== null && d !== undefined,
    ).length;
    if (filled !== 0 && filled !== 3) throw new VariantDimensionsIncompleteError();
}

/**
 * Varian = unit yang dijual: SKU, harga dasar, data pengiriman, dan pilihan opsi atribut.
 * Dimensi dan berat adalah bahan tarif kurir.
 */
export class Variant {
    private constructor(private readonly props: VariantProps) {}

    static create(input: {
        productId: string;
        sku: string;
        barcode?: string | null | undefined;
        price: number;
        weightGrams: number;
        lengthCm?: Dimension;
        widthCm?: Dimension;
        heightCm?: Dimension;
        imageId?: string | null | undefined;
        active?: boolean | undefined;
        position: number;
        options: readonly ChosenOption[];
        now?: Date;
    }): Variant {
        assertDimensionsComplete(input.lengthCm, input.widthCm, input.heightCm);
        const now = input.now ?? new Date();
        return new Variant({
            id: randomUUID(),
            productId: input.productId,
            sku: input.sku,
            barcode: input.barcode ?? null,
            price: input.price,
            weightGrams: input.weightGrams,
            lengthCm: input.lengthCm ?? null,
            widthCm: input.widthCm ?? null,
            heightCm: input.heightCm ?? null,
            imageId: input.imageId ?? null,
            active: input.active ?? true,
            position: input.position,
            options: input.options.map((o) => ({ ...o })),
            createdAt: now,
            updatedAt: now,
        });
    }

    static restore(props: VariantProps): Variant {
        return new Variant({
            ...props,
            options: props.options.map((o) => ({ ...o })),
        });
    }

    get id(): string {
        return this.props.id;
    }
    get productId(): string {
        return this.props.productId;
    }
    get sku(): string {
        return this.props.sku;
    }
    get barcode(): string | null {
        return this.props.barcode;
    }
    get price(): number {
        return this.props.price;
    }
    get weightGrams(): number {
        return this.props.weightGrams;
    }
    get lengthCm(): number | null {
        return this.props.lengthCm;
    }
    get widthCm(): number | null {
        return this.props.widthCm;
    }
    get heightCm(): number | null {
        return this.props.heightCm;
    }
    get imageId(): string | null {
        return this.props.imageId;
    }
    get active(): boolean {
        return this.props.active;
    }
    get position(): number {
        return this.props.position;
    }
    get options(): readonly ChosenOption[] {
        return this.props.options;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }
    get updatedAt(): Date {
        return this.props.updatedAt;
    }

    /** Kunci kombinasi opsi untuk mendeteksi varian kembar dalam satu produk. */
    get combinationKey(): string {
        return combinationKey(this.props.options.map((o) => o.valueId));
    }

    /** Apakah `patch` mengubah harga dasar (butuh permission tersendiri di luar `variant:update`). */
    changesPrice(patch: Pick<VariantPatch, 'price'>): boolean {
        return patch.price !== undefined && patch.price !== this.props.price;
    }

    /**
     * Menerapkan perubahan yang dikirim (`undefined` = tidak diubah). Dimensi digabung dengan nilai sekarang
     * lalu harus lengkap; bila tidak, melempar dan varian tidak berubah.
     */
    edit(patch: VariantPatch, now: Date = new Date()): void {
        const length =
            patch.lengthCm !== undefined ? patch.lengthCm : this.props.lengthCm;
        const width =
            patch.widthCm !== undefined ? patch.widthCm : this.props.widthCm;
        const height =
            patch.heightCm !== undefined ? patch.heightCm : this.props.heightCm;
        assertDimensionsComplete(length, width, height);

        if (patch.sku !== undefined) this.props.sku = patch.sku;
        if (patch.barcode !== undefined) this.props.barcode = patch.barcode;
        if (patch.price !== undefined) this.props.price = patch.price;
        if (patch.weightGrams !== undefined)
            this.props.weightGrams = patch.weightGrams;
        if (patch.imageId !== undefined) this.props.imageId = patch.imageId;
        if (patch.active !== undefined) this.props.active = patch.active;
        this.props.lengthCm = length;
        this.props.widthCm = width;
        this.props.heightCm = height;
        this.props.updatedAt = now;
    }

    /** Mengganti seluruh pilihan opsi (sudah divalidasi lewat `matchOptions`). */
    replaceOptions(options: readonly ChosenOption[]): void {
        this.props.options = options.map((o) => ({ ...o }));
    }
}
