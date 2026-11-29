import { Injectable } from '@nestjs/common';
import type { UpdateOutletInput } from '../../../../../shared/index.js';
import { OutletRepository } from '../../domain/outlet/outlet.repository.js';
import { TenantNotFoundError } from '../../domain/tenant/tenant.errors.js';
import { toOutletView, type OutletView } from './outlet-view.js';

@Injectable()
export class UpdateOutletUseCase {
    constructor(private readonly outlets: OutletRepository) {}

    async execute(id: string, input: UpdateOutletInput): Promise<OutletView> {
        const outlet = await this.outlets.findById(id);
        if (!outlet) throw new TenantNotFoundError();
        outlet.update(input);
        await this.outlets.save(outlet);
        return toOutletView(outlet);
    }
}
