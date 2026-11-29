import { z } from 'zod';
import { paginationQuerySchema } from './pagination.js';

const id = z.string().min(1);
const name = z.string().trim().min(2).max(120);
const slug = z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/**
 * Harga dalam rupiah bulat (tanpa decimal). Batas = INTEGER Postgres
 */
export const rupiahSchema = z.number().int().min(0).max(2_000_000_000);

/**
 * Referensi gambar ( dari modul media) siap tampil.
 */
export const mediaRefSchema = z.object({
    id: z.string(),
    url: z.url(),
    width: z.number().int(),
    height: z.number().int(),
});
export type MediaRefDto = z.infer<typeof mediaRefSchema>;

// Category
export const categorySchema = z.object({
    id: z.string(),
    parentId: z.string().nullable(),
    name: z.string(),
    slug: z.string(),
    position: z.number().int(),
    image: mediaRefSchema.nullable(),
});
export type CategoryDto = z.infer<typeof categorySchema>;

export const createCategoryInputSchema = z.object({
    name,
    parentId: id.nullable().optional(),
    imageId: id.nullable().optional(),
    position: z.number().int().min(0).max(100_000).optional(),
});
export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;

export const updateCategoryInputSchema = createCategoryInputSchema.partial();
export type UpdateCategoryInput = z.infer<typeof updateCategoryInputSchema>;

// Brand
export const brandSchema = z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    logo: mediaRefSchema.nullable(),
});
export type BrandDto = z.infer<typeof brandSchema>;

export const createBrandInputSchema = z.object({
    name,
    logoId: id.nullable().optional(),
});
export type CreateBrandInput = z.infer<typeof createBrandInputSchema>;
export const updateBrandInputSchema = createBrandInputSchema.partial();
export type UpdateBrandInput = z.infer<typeof updateBrandInputSchema>;

// Attribute
export const attributeValueSchema = z.object({
    id: z.string(),
    value: z.string(),
    position: z.number().int(),
});
export type AttributeValueDto = z.infer<typeof attributeValueSchema>;

export const attributeSchema = z.object({
    id: z.string(),
    name: z.string(),
    values: z.array(attributeValueSchema),
});
export type AttributeDto = z.infer<typeof attributeSchema>;

const valueText = z.string().trim().min(1).max(80);
export const createAttributeInputSchema = z.object({
    name,
    values: z
        .array(valueText)
        .max(100)
        .default([])
        .refine(
            (v) => new Set(v).size === v.length,
            'Nilai attribute harus unik',
        ),
});
export type CreateAttributeInput = z.infer<typeof createAttributeInputSchema>;
export const updateAttributeInputSchema = z.object({ name });
export type UpdateAttributeInput = z.infer<typeof updateAttributeInputSchema>;
export const attributeValueInputSchema = z.object({ value: valueText });
export type AttributeValueInput = z.infer<typeof attributeValueInputSchema>;

// Variant

/** Dimensi paket dalam cm (kurir menghitung berat volumetrik: p x l x t / 6000). */
const dimensionCm = z.number().int().min(1).max(1000);

const variantFields = z.object({
    sku: z.string().trim().min(1).max(64),
    barcode: z.string().trim().min(1).max(64).nullable().optional(),
    /** Harga dasar (semua outlet). Outlet bisa menimpanya lewat override. */
    price: rupiahSchema,
    /** Berat dalam gram, dasar tarif kurir. */
    weightGrams: z.number().int().min(0).max(1_000_000),
    /** Panjang, lebar, tinggi: isi ketiganya atau tidak sama sekali. */
    lengthCm: dimensionCm.nullable().optional(),
    widthCm: dimensionCm.nullable().optional(),
    heightCm: dimensionCm.nullable().optional(),
    imageId: id.nullable().optional(),
    active: z.boolean().optional(),
});

/** Satu nilai untuk tiap atribut milik produk (urutan bebas). */
const optionValueIds = z.array(id).max(10);

export const createVariantInputSchema = variantFields.extend({
    optionValueIds: optionValueIds.default([]),
});
export type CreateVariantInput = z.infer<typeof createVariantInputSchema>;

/**
 * Sengaja TIDAK diturunkan dari skema create: `.partial()` pada field ber-default akan mengisi default saat
 * field tidak dikirim, sehingga PATCH biasa menghapus opsi varian. Di sini `optionValueIds` yang tak dikirim
 * berarti "tidak diubah".
 */
export const updateVariantInputSchema = variantFields.partial().extend({
    optionValueIds: optionValueIds.optional(),
});
export type UpdateVariantInput = z.infer<typeof updateVariantInputSchema>;

export const variantOptionSchema = z.object({
    attributeId: z.string(),
    attributeName: z.string(),
    valueId: z.string(),
    value: z.string(),
});

export const variantSchema = z.object({
    id: z.string(),
    productId: z.string(),
    sku: z.string(),
    barcode: z.string().nullable(),
    price: z.number().int(),
    weightGrams: z.number().int(),
    lengthCm: z.number().int().nullable(),
    widthCm: z.number().int().nullable(),
    heightCm: z.number().int().nullable(),
    image: mediaRefSchema.nullable(),
    active: z.boolean(),
    options: z.array(variantOptionSchema),
});
export type VariantDto = z.infer<typeof variantSchema>;

// Product
export const PRODUCT_STATUSES = ['draft', 'active', 'archived'] as const;
export const productStatusSchema = z.enum(PRODUCT_STATUSES);
export type ProductStatus = z.infer<typeof productStatusSchema>;

export const createProductInputSchema = z.object({
    name,
    slug: slug.optional(),
    description: z.string().max(20_000).nullable().optional(),
    categoryId: id.nullable().optional(),
    brandId: id.nullable().optional(),
    /** false untuk barang tak berwujud (jasa, voucher): berat tidak wajib. */
    requiresShipping: z.boolean().default(true),
    /** Atribut pembentuk varian. Tetap setelah produk punya varian. */
    attributeIds: z
        .array(id)
        .max(5)
        .default([])
        .refine((v) => new Set(v).size === v.length, 'Atribut harus unik'),
    mediaIds: z.array(id).max(20).default([]),
    /** Produk selalu lahir sebagai draft; terbitkan lewat `status: 'active'`. */
    variants: z.array(createVariantInputSchema).min(1).max(100),
});
export type CreateProductInput = z.infer<typeof createProductInputSchema>;

export const updateProductInputSchema = z.object({
    name: name.optional(),
    description: z.string().max(20_000).nullable().optional(),
    categoryId: id.nullable().optional(),
    brandId: id.nullable().optional(),
    requiresShipping: z.boolean().optional(),
    status: productStatusSchema.optional(),
    mediaIds: z.array(id).max(20).optional(),
});
export type UpdateProductInput = z.infer<typeof updateProductInputSchema>;

export const productSchema = z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    description: z.string().nullable(),
    status: productStatusSchema,
    categoryId: z.string().nullable(),
    brandId: z.string().nullable(),
    requiresShipping: z.boolean(),
    attributes: z.array(z.object({ id: z.string(), name: z.string() })),
    gallery: z.array(mediaRefSchema),
    variants: z.array(variantSchema),
    createdAt: z.string(),
});
export type ProductDto = z.infer<typeof productSchema>;

export const productListItemSchema = z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    status: productStatusSchema,
    categoryId: z.string().nullable(),
    brandId: z.string().nullable(),
    cover: mediaRefSchema.nullable(),
    variantCount: z.number().int(),
    minPrice: z.number().int().nullable(),
    maxPrice: z.number().int().nullable(),
});
export type ProductListItemDto = z.infer<typeof productListItemSchema>;

const textFilter = z.string().trim().min(1).max(100).optional();
export const listProductsQuerySchema = paginationQuerySchema.extend({
    q: textFilter,
    categoryId: id.optional(),
    brandId: id.optional(),
    status: productStatusSchema.optional(),
});
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

// Catalog per outlet
/** Label kombinasi opsi, mis. "Hitam / 256GB". Kosong untuk produk tanpa atribut. */
export const outletVariantSchema = z.object({
    id: z.string(),
    sku: z.string(),
    label: z.string(),
    active: z.boolean(),
    basePrice: z.number().int(),
    priceOverride: z.number().int().nullable(),
    /** Harga yang berlaku di outlet ini: override bila ada, selain itu harga dasar. */
    price: z.number().int(),
    hidden: z.boolean(),
});
export type OutletVariantDto = z.infer<typeof outletVariantSchema>;

export const outletProductSchema = z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    status: productStatusSchema,
    categoryId: z.string().nullable(),
    brandId: z.string().nullable(),
    cover: mediaRefSchema.nullable(),
    /** Produk disembunyikan di outlet ini. */
    hidden: z.boolean(),
    variants: z.array(outletVariantSchema),
});
export type OutletProductDto = z.infer<typeof outletProductSchema>;

const flag = z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional();
export const listOutletProductsQuerySchema = paginationQuerySchema.extend({
    q: textFilter,
    categoryId: id.optional(),
    brandId: id.optional(),
    /** `hidden` = tinjau pengecualian saja; `visible` = yang tampil di outlet. */
    visibility: z.enum(['all', 'visible', 'hidden']).default('all'),
    /** true = hanya produk yang punya varian dengan harga khusus outlet. */
    overridden: flag,
});
export type ListOutletProductsQuery = z.infer<
    typeof listOutletProductsQuerySchema
>;

export const setOutletVariantInputSchema = z
    .object({
        /** Harga khusus outlet; `null` = kembali ke harga dasar. */
        priceOverride: rupiahSchema.nullable().optional(),
        hidden: z.boolean().optional(),
    })
    .refine(
        (v) => v.priceOverride !== undefined || v.hidden !== undefined,
        'Isi priceOverride dan/atau hidden',
    );
export type SetOutletVariantInput = z.infer<typeof setOutletVariantInputSchema>;

/** Sasaran aksi massal: pilihan manual, hasil filter, atau seluruh katalog. */
export const visibilityScopeSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('products'),
        productIds: z.array(id).min(1).max(1000),
    }),
    z
        .object({
            type: z.literal('filter'),
            /** Termasuk seluruh sub-kategorinya. */
            categoryId: id.optional(),
            brandId: id.optional(),
            q: textFilter,
        })
        .refine(
            (f) => f.categoryId || f.brandId || f.q,
            'Filter tidak boleh kosong; pakai type "all" untuk seluruh katalog',
        ),
    z.object({ type: z.literal('all') }),
]);
export type VisibilityScope = z.infer<typeof visibilityScopeSchema>;

export const setVisibilityInputSchema = z.object({
    hidden: z.boolean(),
    scope: visibilityScopeSchema,
});
export type SetVisibilityInput = z.infer<typeof setVisibilityInputSchema>;

export const visibilityResultSchema = z.object({ affected: z.number().int() });
export type VisibilityResultDto = z.infer<typeof visibilityResultSchema>;
