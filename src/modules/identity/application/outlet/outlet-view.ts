import type { Outlet, OutletStatus } from '../../domain/outlet/outlet.js';

export interface OutletView {
    id: string;
    slug: string;
    name: string;
    status: OutletStatus;
}

export const toOutletView = (o: Outlet): OutletView => ({
    id: o.id,
    slug: o.slug,
    name: o.name,
    status: o.status,
});
