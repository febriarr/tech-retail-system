import type { OutletDto } from '../../../../../shared/index.js';
import type { OutletView } from '../../application/outlet/outlet-view.js';

export const presentOutlet = (v: OutletView): OutletDto => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    status: v.status,
});
