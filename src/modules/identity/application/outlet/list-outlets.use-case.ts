import { Injectable } from '@nestjs/common';
import { OutletRepository } from '../../domain/outlet/outlet.repository.js';
import { toOutletView, type OutletView } from './outlet-view.js';

@Injectable()
export class ListOutletsUseCase {
    constructor(private readonly outlets: OutletRepository) {}

    async execute(): Promise<OutletView[]> {
        return (await this.outlets.list()).map(toOutletView);
    }
}
