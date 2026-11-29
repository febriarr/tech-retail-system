import { randomUUID } from 'node:crypto';
import { slugify } from '../slug.js';
import { CategoryCycleError } from './category.errors.js';
import { wouldCreateCycle, type CategoryNode } from './category-tree.js';

export interface CategoryProps {
    id: string;
    parentId: string | null;
    name: string;
    slug: string;
    position: number;
    imageId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Satu simpul pohon kategori. Slug ditetapkan saat dibuat dan TIDAK ikut berubah saat nama diganti,
 * supaya URL storefront tidak putus.
 */
export class Category {
    private constructor(private readonly props: CategoryProps) {}

    /** Dasar slug dari nama; pemanggil menambahkan akhiran angka bila bentrok (`uniqueSlug`). */
    static slugBase(name: string): string {
        return slugify(name, 'kategori');
    }

    static create(input: {
        name: string;
        slug: string;
        parentId?: string | null | undefined;
        imageId?: string | null | undefined;
        position?: number | undefined;
        now?: Date;
    }): Category {
        const now = input.now ?? new Date();
        return new Category({
            id: randomUUID(),
            parentId: input.parentId ?? null,
            name: input.name,
            slug: input.slug,
            position: input.position ?? 0,
            imageId: input.imageId ?? null,
            createdAt: now,
            updatedAt: now,
        });
    }

    static restore(props: CategoryProps): Category {
        return new Category({ ...props });
    }

    get id(): string {
        return this.props.id;
    }
    get parentId(): string | null {
        return this.props.parentId;
    }
    get name(): string {
        return this.props.name;
    }
    get slug(): string {
        return this.props.slug;
    }
    get position(): number {
        return this.props.position;
    }
    get imageId(): string | null {
        return this.props.imageId;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }
    get updatedAt(): Date {
        return this.props.updatedAt;
    }

    /**
     * Memindahkan ke bawah `parentId` (`null` = ke akar). Menolak bila induk barunya adalah kategori ini
     * sendiri atau salah satu turunannya. `tree` = seluruh kategori saat ini.
     */
    moveTo(parentId: string | null, tree: readonly CategoryNode[]): void {
        if (parentId && wouldCreateCycle(tree, this.props.id, parentId)) {
            throw new CategoryCycleError();
        }
        this.props.parentId = parentId;
    }

    /** Mengubah atribut yang dikirim saja (`undefined` = tidak diubah). */
    edit(
        patch: {
            name?: string | undefined;
            imageId?: string | null | undefined;
            position?: number | undefined;
        },
        now: Date = new Date(),
    ): void {
        if (patch.name !== undefined) this.props.name = patch.name;
        if (patch.imageId !== undefined) this.props.imageId = patch.imageId;
        if (patch.position !== undefined) this.props.position = patch.position;
        this.props.updatedAt = now;
    }
}
