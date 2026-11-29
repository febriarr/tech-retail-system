import { Module } from '@nestjs/common';
import { MODULE_PERMISSIONS } from '../../common/auth/module-permissions.token.js';
import { MediaModule } from '../media/index.js';
import { AddAttributeValueUseCase } from './application/attribute/add-attribute-value.use-case.js';
import { AttributeQuery } from './application/attribute/attribute.query.js';
import { CreateAttributeUseCase } from './application/attribute/create-attribute.use-case.js';
import { DeleteAttributeUseCase } from './application/attribute/delete-attribute.use-case.js';
import { ListAttributesUseCase } from './application/attribute/list-attributes.use-case.js';
import { RemoveAttributeValueUseCase } from './application/attribute/remove-attribute-value.use-case.js';
import { RenameAttributeValueUseCase } from './application/attribute/rename-attribute-value.use-case.js';
import { RenameAttributeUseCase } from './application/attribute/rename-attribute.use-case.js';
import { BrandQuery } from './application/brand/brand.query.js';
import { CreateBrandUseCase } from './application/brand/create-brand.use-case.js';
import { DeleteBrandUseCase } from './application/brand/delete-brand.use-case.js';
import { ListBrandsUseCase } from './application/brand/list-brands.use-case.js';
import { UpdateBrandUseCase } from './application/brand/update-brand.use-case.js';
import { CatalogReader } from './application/catalog-reader.js';
import { CategoryQuery } from './application/category/category.query.js';
import { CreateCategoryUseCase } from './application/category/create-category.use-case.js';
import { DeleteCategoryUseCase } from './application/category/delete-category.use-case.js';
import { ListCategoriesUseCase } from './application/category/list-categories.use-case.js';
import { UpdateCategoryUseCase } from './application/category/update-category.use-case.js';
import { ListOutletProductsUseCase } from './application/outlet-catalog/list-outlet-products.use-case.js';
import { OutletCatalogQuery } from './application/outlet-catalog/outlet-catalog.query.js';
import { SetOutletVariantUseCase } from './application/outlet-catalog/set-outlet-variant.use-case.js';
import { SetOutletVisibilityUseCase } from './application/outlet-catalog/set-outlet-visibility.use-case.js';
import { CreateProductUseCase } from './application/product/create-product.use-case.js';
import { DeleteProductUseCase } from './application/product/delete-product.use-case.js';
import { GetProductUseCase } from './application/product/get-product.use-case.js';
import { ListProductsUseCase } from './application/product/list-products.use-case.js';
import { ProductQuery } from './application/product/product.query.js';
import { UpdateProductUseCase } from './application/product/update-product.use-case.js';
import { CreateVariantUseCase } from './application/variant/create-variant.use-case.js';
import { DeleteVariantUseCase } from './application/variant/delete-variant.use-case.js';
import { UpdateVariantUseCase } from './application/variant/update-variant.use-case.js';
import { VariantQuery } from './application/variant/variant.query.js';
import { CATALOG_PERMISSIONS } from './catalog.permissions.js';
import { AttributeRepository } from './domain/attribute/attribute.repository.js';
import { BrandRepository } from './domain/brand/brand.repository.js';
import { CategoryRepository } from './domain/category/category.repository.js';
import { OutletCatalogRepository } from './domain/outlet-catalog/outlet-catalog.repository.js';
import { ProductRepository } from './domain/product/product.repository.js';
import { VariantRepository } from './domain/variant/variant.repository.js';
import { DrizzleAttributeQuery } from './infrastructure/attribute/drizzle-attribute.query.js';
import { DrizzleAttributeRepository } from './infrastructure/attribute/drizzle-attribute.repository.js';
import { DrizzleBrandQuery } from './infrastructure/brand/drizzle-brand.query.js';
import { DrizzleBrandRepository } from './infrastructure/brand/drizzle-brand.repository.js';
import { DrizzleCategoryQuery } from './infrastructure/category/drizzle-category.query.js';
import { DrizzleCategoryRepository } from './infrastructure/category/drizzle-category.repository.js';
import { DrizzleOutletCatalogQuery } from './infrastructure/outlet-catalog/drizzle-outlet-catalog.query.js';
import { DrizzleOutletCatalogRepository } from './infrastructure/outlet-catalog/drizzle-outlet-catalog.repository.js';
import { DrizzleProductQuery } from './infrastructure/product/drizzle-product.query.js';
import { DrizzleProductRepository } from './infrastructure/product/drizzle-product.repository.js';
import { DrizzleVariantQuery } from './infrastructure/variant/drizzle-variant.query.js';
import { DrizzleVariantRepository } from './infrastructure/variant/drizzle-variant.repository.js';
import { AttributeController } from './presentation/attribute/attribute.controller.js';
import { BrandController } from './presentation/brand/brand.controller.js';
import { CategoryController } from './presentation/category/category.controller.js';
import { OutletCatalogController } from './presentation/outlet-catalog/outlet-catalog.controller.js';
import { ProductController } from './presentation/product/product.controller.js';
import { VariantController } from './presentation/variant/variant.controller.js';

@Module({
    imports: [MediaModule],
    controllers: [
        CategoryController,
        BrandController,
        AttributeController,
        ProductController,
        VariantController,
        OutletCatalogController,
    ],
    providers: [
        // port -> adapter (persistensi aggregate)
        { provide: CategoryRepository, useClass: DrizzleCategoryRepository },
        { provide: BrandRepository, useClass: DrizzleBrandRepository },
        { provide: AttributeRepository, useClass: DrizzleAttributeRepository },
        { provide: ProductRepository, useClass: DrizzleProductRepository },
        { provide: VariantRepository, useClass: DrizzleVariantRepository },
        {
            provide: OutletCatalogRepository,
            useClass: DrizzleOutletCatalogRepository,
        },
        // port -> adapter (sisi baca)
        { provide: CategoryQuery, useClass: DrizzleCategoryQuery },
        { provide: BrandQuery, useClass: DrizzleBrandQuery },
        { provide: AttributeQuery, useClass: DrizzleAttributeQuery },
        { provide: ProductQuery, useClass: DrizzleProductQuery },
        { provide: VariantQuery, useClass: DrizzleVariantQuery },
        { provide: OutletCatalogQuery, useClass: DrizzleOutletCatalogQuery },
        // use case
        ListCategoriesUseCase,
        CreateCategoryUseCase,
        UpdateCategoryUseCase,
        DeleteCategoryUseCase,
        ListBrandsUseCase,
        CreateBrandUseCase,
        UpdateBrandUseCase,
        DeleteBrandUseCase,
        ListAttributesUseCase,
        CreateAttributeUseCase,
        RenameAttributeUseCase,
        DeleteAttributeUseCase,
        AddAttributeValueUseCase,
        RenameAttributeValueUseCase,
        RemoveAttributeValueUseCase,
        ListProductsUseCase,
        GetProductUseCase,
        CreateProductUseCase,
        UpdateProductUseCase,
        DeleteProductUseCase,
        CreateVariantUseCase,
        UpdateVariantUseCase,
        DeleteVariantUseCase,
        ListOutletProductsUseCase,
        SetOutletVariantUseCase,
        SetOutletVisibilityUseCase,
        // API untuk modul lain
        CatalogReader,
        { provide: MODULE_PERMISSIONS, useValue: CATALOG_PERMISSIONS },
    ],
    exports: [CatalogReader],
})
export class CatalogModule {}
