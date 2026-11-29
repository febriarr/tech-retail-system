import { Injectable } from '@nestjs/common';
import type { CreateOutletInput } from '../../../../../shared/index.js';
import { Company } from '../../domain/company/company.js';
import { CompanyRepository } from '../../domain/company/company.repository.js';
import { Outlet } from '../../domain/outlet/outlet.js';
import { pickFreeSlug } from '../../domain/outlet/outlet-slug.js';
import { OutletRepository } from '../../domain/outlet/outlet.repository.js';
import { toOutletView, type OutletView } from './outlet-view.js';

@Injectable()
export class CreateOutletUseCase {
    constructor(
        private readonly outlets: OutletRepository,
        private readonly companies: CompanyRepository,
    ) {}

    async execute(input: CreateOutletInput): Promise<OutletView> {
        Company.assertSetup(await this.companies.find());
        const slug =
            input.slug ??
            (await pickFreeSlug(input.name, (s) => this.outlets.slugExists(s)));
        const outlet = Outlet.create({ name: input.name, slug });
        await this.outlets.add(outlet);
        return toOutletView(outlet);
    }
}
