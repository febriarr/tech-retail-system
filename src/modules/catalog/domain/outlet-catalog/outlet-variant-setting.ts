export interface OutletVariantSettingProps {
    variantId: string;
    outletId: string;
    /** Harga khusus outlet (rupiah bulat); null = pakai harga dasar. */
    priceOverride: number | null;
    hidden: boolean;
}

/**
 * Pengecualian satu varian di satu outlet: harga khusus dan/atau tersembunyi. Keadaan bawaan (tanpa override,
 * tidak tersembunyi) tidak disimpan, jadi tabel hanya berisi pengecualian.
 */
export class OutletVariantSetting {
    private constructor(private readonly props: OutletVariantSettingProps) {}

    /** Keadaan bawaan sebuah varian di sebuah outlet. */
    static defaultFor(variantId: string, outletId: string): OutletVariantSetting {
        return new OutletVariantSetting({
            variantId,
            outletId,
            priceOverride: null,
            hidden: false,
        });
    }

    static restore(props: OutletVariantSettingProps): OutletVariantSetting {
        return new OutletVariantSetting({ ...props });
    }

    get variantId(): string {
        return this.props.variantId;
    }
    get outletId(): string {
        return this.props.outletId;
    }
    get priceOverride(): number | null {
        return this.props.priceOverride;
    }
    get hidden(): boolean {
        return this.props.hidden;
    }

    /** true bila kembali ke bawaan, sehingga barisnya harus dihapus (bukan disimpan). */
    get isDefault(): boolean {
        return this.props.priceOverride === null && !this.props.hidden;
    }

    /** `undefined` = tidak diubah; `priceOverride: null` = kembali ke harga dasar. */
    apply(patch: {
        priceOverride?: number | null | undefined;
        hidden?: boolean | undefined;
    }): void {
        if (patch.priceOverride !== undefined)
            this.props.priceOverride = patch.priceOverride;
        if (patch.hidden !== undefined) this.props.hidden = patch.hidden;
    }
}
