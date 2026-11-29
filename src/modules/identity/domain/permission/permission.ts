import { CUSTOM_PERMISSION_GROUP } from '../../../../../shared/index.js';
import {
    PermissionImmutableError,
    PermissionNotFoundError,
} from './permission.errors.js';

export interface PermissionProps {
    key: string;
    description: string;
    group: string;
    /** true = berasal dari kode (disinkronkan saat boot); false = dibuat lewat API. */
    isSystem: boolean;
    /** Permission kode yang sudah dihapus dari kode ditandai tidak aktif, bukan dihapus. */
    active: boolean;
    createdAt: Date;
}

export class Permission {
    private constructor(private readonly props: PermissionProps) {}

    /** Permission buatan frontend (grup `custom`). */
    static createCustom(
        input: { key: string; description: string },
        now: Date = new Date(),
    ): Permission {
        return new Permission({
            key: input.key,
            description: input.description,
            group: CUSTOM_PERMISSION_GROUP,
            isSystem: false,
            active: true,
            createdAt: now,
        });
    }

    static restore(props: PermissionProps): Permission {
        return new Permission({ ...props });
    }

    /** Semua kunci yang diminta harus ada dan aktif; yang tidak dikenal dilaporkan sekaligus. */
    static assertAllActive(
        requested: readonly string[],
        activeKeys: readonly string[],
    ): void {
        const known = new Set(activeKeys);
        const unknown = [...new Set(requested)].filter((k) => !known.has(k));
        if (unknown.length > 0) throw new PermissionNotFoundError(unknown);
    }

    get key(): string {
        return this.props.key;
    }
    get description(): string {
        return this.props.description;
    }
    get group(): string {
        return this.props.group;
    }
    get isSystem(): boolean {
        return this.props.isSystem;
    }
    get active(): boolean {
        return this.props.active;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }

    /** Hanya permission buatan frontend yang boleh dihapus. */
    assertDeletable(): void {
        if (this.props.isSystem) throw new PermissionImmutableError();
    }
}
