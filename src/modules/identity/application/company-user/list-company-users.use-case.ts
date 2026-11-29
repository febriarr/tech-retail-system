import { Injectable } from '@nestjs/common';
import type { ListCompanyUsersQuery } from '../../../../../shared/index.js';
import { CompanyUserQuery } from './company-user.query.js';
import { toCompanyUserView, type CompanyUserView } from './company-user-view.js';

@Injectable()
export class ListCompanyUsersUseCase {
    constructor(private readonly users: CompanyUserQuery) {}

    async execute(
        query: ListCompanyUsersQuery,
    ): Promise<{ items: CompanyUserView[]; total: number }> {
        const { records, total } = await this.users.search({
            q: query.q,
            limit: query.perPage,
            offset: (query.page - 1) * query.perPage,
        });
        return { items: records.map(toCompanyUserView), total };
    }
}
