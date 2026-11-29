import { randomUUID } from 'node:crypto';
import { slugify } from '../slug.js';

export interface BrandProps {
    id: string;
    name: string;
    slug: string;
    logoId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

/** Nama brand harus unik; slug diturunkan dari nama sehingga slug kembar = brand kembar. */
export class Brand {
    private constructor(private readonly props: BrandProps) {}

    static slugFor(name: string): string {
        return slugify(name, 'brand');
    }

    static create(input: {
        name: string;
        logoId?: string | null | undefined;
        now?: Date;
    }): Brand {
        const now = input.now ?? new Date();
        return new Brand({
            id: randomUUID(),
            name: input.name,
            slug: Brand.slugFor(input.name),
            logoId: input.logoId ?? null,
            createdAt: now,
            updatedAt: now,
        });
    }

    static restore(props: BrandProps): Brand {
        return new Brand({ ...props });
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
    get logoId(): string | null {
        return this.props.logoId;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }
    get updatedAt(): Date {
        return this.props.updatedAt;
    }

    /** Slug yang akan dimiliki brand ini bila namanya diganti menjadi `name`. */
    willChangeSlug(name: string): boolean {
        return Brand.slugFor(name) !== this.props.slug;
    }

    /** Mengubah field yang dikirim; mengganti nama ikut menghitung ulang slug. */
    edit(
        patch: {
            name?: string | undefined;
            logoId?: string | null | undefined;
        },
        now: Date = new Date(),
    ): void {
        if (patch.name !== undefined) {
            this.props.name = patch.name;
            this.props.slug = Brand.slugFor(patch.name);
        }
        if (patch.logoId !== undefined) this.props.logoId = patch.logoId;
        this.props.updatedAt = now;
    }
}
