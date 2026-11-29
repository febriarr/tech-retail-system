import { ALL_PERMISSIONS } from '../../../../../shared/index.js';

/** Yang dibutuhkan aturan domain dari kumpulan permission pelaku. */
export interface PermissionCheck {
    has(key: string): boolean;
    missing(required: readonly string[]): string[];
}

/** Kumpulan permission efektif seorang pengguna di satu outlet. `all` = owner / super_admin. */
export class PermissionSet implements PermissionCheck {
    private constructor(
        private readonly everything: boolean,
        private readonly keys: ReadonlySet<string>,
    ) {}

    static all(): PermissionSet {
        return new PermissionSet(true, new Set());
    }

    static of(keys: Iterable<string>): PermissionSet {
        return new PermissionSet(false, new Set(keys));
    }

    get isAll(): boolean {
        return this.everything;
    }

    has(key: string): boolean {
        return this.everything || this.keys.has(key);
    }

    /** Permission dari `required` yang TIDAK dimiliki. Kosong berarti semuanya tercakup. */
    missing(required: readonly string[]): string[] {
        return this.everything ? [] : required.filter((k) => !this.keys.has(k));
    }

    toArray(): string[] {
        return this.everything ? [ALL_PERMISSIONS] : [...this.keys].sort();
    }
}
