import type { Outlet } from './outlet.js';

export abstract class OutletRepository {
    abstract findById(id: string): Promise<Outlet | null>;
    abstract slugExists(slug: string): Promise<boolean>;
    /** Semua outlet, urut nama. */
    abstract list(): Promise<Outlet[]>;
    /** Melempar `OutletSlugTakenError` bila slug sudah dipakai. */
    abstract add(outlet: Outlet): Promise<void>;
    abstract save(outlet: Outlet): Promise<void>;
}
