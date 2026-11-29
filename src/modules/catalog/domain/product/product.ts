import { randomUUID } from 'node:crypto';
import type { ProductStatus } from '../../../../../shared/index.js';
import { slugify } from '../slug.js';
import { VariantIsLastError } from '../variant/variant.errors.js';
import {
    ProductAttributesLockedError,
    ProductNotPublishableError,
} from './product.errors.js';
import { publishProblems, type VariantFacts } from './publish-check.js';

export interface ProductProps {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    requiresShipping: boolean;
    /** Atribut pembentuk varian, berurutan. */
    attributeIds: string[];
    /** Galeri berurutan; yang pertama adalah sampul. */
    mediaIds: string[];
    createdAt: Date;
    updatedAt: Date;
}

export interface ProductPatch {
    name?: string | undefined;
    description?: string | null | undefined;
    categoryId?: string | null | undefined;
    brandId?: string | null | undefined;
    requiresShipping?: boolean | undefined;
    status?: ProductStatus | undefined;
    /** undefined = galeri tidak diubah; array = menggantikan seluruh galeri. */
    mediaIds?: readonly string[] | undefined;
}

/**
 * Produk company-wide. Siklus: `draft` -> `active` -> `archived`. Harga, berat, dan SKU ada di varian
 * (aggregate `Variant`), tetapi aturan "boleh terbit" yang bergantung pada varian dijaga di sini.
 */
export class Product {
    private constructor(private readonly props: ProductProps) {}

    static slugBase(name: string): string {
        return slugify(name, 'produk');
    }

    /** Produk selalu lahir sebagai `draft`. */
    static create(input: {
        name: string;
        slug: string;
        description?: string | null | undefined;
        categoryId?: string | null | undefined;
        brandId?: string | null | undefined;
        requiresShipping: boolean;
        attributeIds: readonly string[];
        mediaIds: readonly string[];
        now?: Date;
    }): Product {
        const now = input.now ?? new Date();
        return new Product({
            id: randomUUID(),
            name: input.name,
            slug: input.slug,
            description: input.description ?? null,
            status: 'draft',
            categoryId: input.categoryId ?? null,
            brandId: input.brandId ?? null,
            requiresShipping: input.requiresShipping,
            attributeIds: [...input.attributeIds],
            mediaIds: [...input.mediaIds],
            createdAt: now,
            updatedAt: now,
        });
    }

    static restore(props: ProductProps): Product {
        return new Product({
            ...props,
            attributeIds: [...props.attributeIds],
            mediaIds: [...props.mediaIds],
        });
    }

    get id(): string {
        return this.props.id;
    }
    get name(): string {
        return this.props.name;
    }
    get slug(): string {
        return this.props.slug;
    }
    get description(): string | null {
        return this.props.description;
    }
    get status(): ProductStatus {
        return this.props.status;
    }
    get categoryId(): string | null {
        return this.props.categoryId;
    }
    get brandId(): string | null {
        return this.props.brandId;
    }
    get requiresShipping(): boolean {
        return this.props.requiresShipping;
    }
    get attributeIds(): readonly string[] {
        return this.props.attributeIds;
    }
    get mediaIds(): readonly string[] {
        return this.props.mediaIds;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }
    get updatedAt(): Date {
        return this.props.updatedAt;
    }
    get isActive(): boolean {
        return this.props.status === 'active';
    }

    /**
     * Apakah `patch` memicu pemeriksaan terbit: status menjadi `active` (sebelumnya bukan), atau
     * `requiresShipping` berubah saat produk `active`. Pemanggil memuat varian hanya bila ini true.
     */
    needsPublishCheck(patch: ProductPatch): boolean {
        const status = patch.status ?? this.props.status;
        const requiresShipping =
            patch.requiresShipping ?? this.props.requiresShipping;
        const becomesActive = status === 'active' && !this.isActive;
        const shippingChangedWhileActive =
            status === 'active' &&
            requiresShipping !== this.props.requiresShipping;
        return becomesActive || shippingChangedWhileActive;
    }

    /**
     * Menerapkan perubahan. Bila `needsPublishCheck(patch)`, `variants` (varian produk saat ini) harus
     * lolos pemeriksaan terbit, kalau tidak melempar `ProductNotPublishableError` dan produk tidak berubah.
     */
    update(
        patch: ProductPatch,
        variants: readonly VariantFacts[],
        now: Date = new Date(),
    ): void {
        if (this.needsPublishCheck(patch)) {
            const problems = publishProblems(
                patch.requiresShipping ?? this.props.requiresShipping,
                variants,
            );
            if (problems.length > 0) throw new ProductNotPublishableError(problems);
        }
        if (patch.name !== undefined) this.props.name = patch.name;
        if (patch.description !== undefined)
            this.props.description = patch.description;
        if (patch.categoryId !== undefined)
            this.props.categoryId = patch.categoryId;
        if (patch.brandId !== undefined) this.props.brandId = patch.brandId;
        if (patch.requiresShipping !== undefined)
            this.props.requiresShipping = patch.requiresShipping;
        if (patch.status !== undefined) this.props.status = patch.status;
        if (patch.mediaIds !== undefined)
            this.props.mediaIds = [...patch.mediaIds];
        this.props.updatedAt = now;
    }

    /**
     * Atribut pembentuk varian terkunci setelah produk punya varian. `variantCount` = jumlah varian saat ini.
     */
    replaceAttributes(
        attributeIds: readonly string[],
        variantCount: number,
    ): void {
        if (variantCount > 0) throw new ProductAttributesLockedError();
        this.props.attributeIds = [...attributeIds];
    }

    /**
     * Produk yang sudah `active` tidak boleh menjadi tak layak jual oleh perubahan varian.
     * `variants` = keadaan varian SESUDAH perubahan.
     */
    assertStillPublishable(variants: readonly VariantFacts[]): void {
        if (!this.isActive) return;
        const problems = publishProblems(this.props.requiresShipping, variants);
        if (problems.length > 0) throw new ProductNotPublishableError(problems);
    }

    /**
     * Menghapus varian: produk harus tetap punya minimal satu varian, dan tetap layak jual bila `active`.
     * `variants` = seluruh varian produk saat ini.
     */
    assertCanRemoveVariant(
        variants: readonly (VariantFacts & { id: string })[],
        variantId: string,
    ): void {
        if (variants.length <= 1) throw new VariantIsLastError();
        this.assertStillPublishable(variants.filter((v) => v.id !== variantId));
    }
}
