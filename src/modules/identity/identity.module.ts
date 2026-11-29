import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR, DiscoveryModule } from '@nestjs/core';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { MODULE_PERMISSIONS } from '../../common/auth/module-permissions.token.js';
import { CurrentTenant } from '../../common/tenant/current-tenant.js';
import { ENV, type Env } from '../../config/env.js';
import { DB, type Db } from '../../database/db.js';
import { TransactionModule } from '../transaction/index.js';
import { AccessResolver } from './application/access/access-resolver.js';
import { CompanyUserQuery } from './application/company-user/company-user.query.js';
import { ListCompanyUsersUseCase } from './application/company-user/list-company-users.use-case.js';
import { SetCompanyRoleUseCase } from './application/company-user/set-company-role.use-case.js';
import { GetCompanyInfoUseCase } from './application/company/get-company-info.use-case.js';
import { GetSetupStatusUseCase } from './application/company/get-setup-status.use-case.js';
import { SetupCompanyUseCase } from './application/company/setup-company.use-case.js';
import { GetMeUseCase } from './application/me/get-me.use-case.js';
import { AddMemberUseCase } from './application/member/add-member.use-case.js';
import { ListMembersUseCase } from './application/member/list-members.use-case.js';
import { MemberQuery } from './application/member/member.query.js';
import { RemoveMemberUseCase } from './application/member/remove-member.use-case.js';
import { UpdateMemberRoleUseCase } from './application/member/update-member-role.use-case.js';
import { CreateOutletUseCase } from './application/outlet/create-outlet.use-case.js';
import { ListOutletsUseCase } from './application/outlet/list-outlets.use-case.js';
import { OutletQuery } from './application/outlet/outlet.query.js';
import { UpdateOutletUseCase } from './application/outlet/update-outlet.use-case.js';
import { CreatePermissionUseCase } from './application/permission/create-permission.use-case.js';
import { DeletePermissionUseCase } from './application/permission/delete-permission.use-case.js';
import { ListPermissionsUseCase } from './application/permission/list-permissions.use-case.js';
import { PermissionCatalog } from './application/permission/permission-catalog.js';
import { SyncSystemPermissionsUseCase } from './application/permission/sync-system-permissions.use-case.js';
import { CreateRoleUseCase } from './application/role/create-role.use-case.js';
import { DeleteRoleUseCase } from './application/role/delete-role.use-case.js';
import { ListAssignableRolesUseCase } from './application/role/list-assignable-roles.use-case.js';
import { ListRolesUseCase } from './application/role/list-roles.use-case.js';
import { SetRolePermissionsUseCase } from './application/role/set-role-permissions.use-case.js';
import { UpdateRoleUseCase } from './application/role/update-role.use-case.js';
import { GetTenantInfoUseCase } from './application/tenant/get-tenant-info.use-case.js';
import { ResolveTenantUseCase } from './application/tenant/resolve-tenant.use-case.js';
import { TenantScope } from './application/tenant/tenant-scope.js';
import { UserProvisioner } from './application/user/user-provisioner.js';
import { CompanyRepository } from './domain/company/company.repository.js';
import { MemberRepository } from './domain/member/member.repository.js';
import { OutletRepository } from './domain/outlet/outlet.repository.js';
import { PermissionRepository } from './domain/permission/permission.repository.js';
import { RoleRepository } from './domain/role/role.repository.js';
import { UserRepository } from './domain/user/user.repository.js';
import { IDENTITY_PERMISSIONS } from './identity.permissions.js';
import { createAuth } from './infrastructure/auth/auth.js';
import { DrizzleCompanyUserQuery } from './infrastructure/company/drizzle-company-user.query.js';
import { DrizzleCompanyRepository } from './infrastructure/company/drizzle-company.repository.js';
import { DrizzleMemberQuery } from './infrastructure/member/drizzle-member.query.js';
import { DrizzleMemberRepository } from './infrastructure/member/drizzle-member.repository.js';
import { DrizzleOutletQuery } from './infrastructure/outlet/drizzle-outlet.query.js';
import { DrizzleOutletRepository } from './infrastructure/outlet/drizzle-outlet.repository.js';
import { DiscoveryPermissionCatalog } from './infrastructure/permission/discovery-permission-catalog.js';
import { DrizzlePermissionRepository } from './infrastructure/permission/drizzle-permission.repository.js';
import { PermissionSyncBootstrap } from './infrastructure/permission/permission-sync.bootstrap.js';
import { DrizzleRoleRepository } from './infrastructure/role/drizzle-role.repository.js';
import { AlsCurrentTenant } from './infrastructure/tenant/als-current-tenant.js';
import { AlsTenantScope } from './infrastructure/tenant/als-tenant-scope.js';
import { TenantRunner } from './infrastructure/tenant/tenant-runner.js';
import { BetterAuthUserProvisioner } from './infrastructure/user/better-auth-user.provisioner.js';
import { DrizzleUserRepository } from './infrastructure/user/drizzle-user.repository.js';
import { CompanyRoleGuard } from './presentation/access/company-role.guard.js';
import { PermissionGuard } from './presentation/access/permission.guard.js';
import { CompanyUserController } from './presentation/company-user/company-user.controller.js';
import { CompanyController } from './presentation/company/company.controller.js';
import { MeController } from './presentation/me/me.controller.js';
import { MemberController } from './presentation/member/member.controller.js';
import { OutletController } from './presentation/outlet/outlet.controller.js';
import { PermissionController } from './presentation/permission/permission.controller.js';
import { AssignableRoleController } from './presentation/role/assignable-role.controller.js';
import { RoleController } from './presentation/role/role.controller.js';
import { SetupController } from './presentation/setup/setup.controller.js';
import { TenantController } from './presentation/tenant/tenant.controller.js';
import { TenantGuard } from './presentation/tenant/tenant.guard.js';
import { TenantInterceptor } from './presentation/tenant/tenant.interceptor.js';

const USE_CASES = [
    // perusahaan & setup
    GetSetupStatusUseCase,
    GetCompanyInfoUseCase,
    SetupCompanyUseCase,
    ListCompanyUsersUseCase,
    SetCompanyRoleUseCase,
    // akses & tenant
    ResolveTenantUseCase,
    GetTenantInfoUseCase,
    GetMeUseCase,
    // outlet
    ListOutletsUseCase,
    CreateOutletUseCase,
    UpdateOutletUseCase,
    // anggota
    ListMembersUseCase,
    AddMemberUseCase,
    UpdateMemberRoleUseCase,
    RemoveMemberUseCase,
    // role
    ListRolesUseCase,
    ListAssignableRolesUseCase,
    CreateRoleUseCase,
    UpdateRoleUseCase,
    SetRolePermissionsUseCase,
    DeleteRoleUseCase,
    // permission
    ListPermissionsUseCase,
    CreatePermissionUseCase,
    DeletePermissionUseCase,
    SyncSystemPermissionsUseCase,
];

/**
 * Global: guard dan `CurrentTenant` dipakai modul lain lewat decorator (`@RequirePermission`, `@TenantScoped`)
 * dan injeksi port, sehingga provider yang dibutuhkan guard harus terlihat di semua modul.
 */
@Global()
@Module({
    imports: [
        DiscoveryModule,
        TransactionModule,
        AuthModule.forRootAsync({
            inject: [DB, ENV],
            useFactory: (db: Db, env: Env) => ({
                auth: createAuth({ db, env }),
            }),
        }),
    ],
    controllers: [
        SetupController,
        CompanyController,
        CompanyUserController,
        MeController,
        TenantController,
        OutletController,
        MemberController,
        PermissionController,
        RoleController,
        AssignableRoleController,
    ],
    providers: [
        ...USE_CASES,
        AccessResolver,

        // port domain -> adapter Drizzle
        { provide: CompanyRepository, useClass: DrizzleCompanyRepository },
        { provide: UserRepository, useClass: DrizzleUserRepository },
        { provide: OutletRepository, useClass: DrizzleOutletRepository },
        { provide: MemberRepository, useClass: DrizzleMemberRepository },
        { provide: RoleRepository, useClass: DrizzleRoleRepository },
        { provide: PermissionRepository, useClass: DrizzlePermissionRepository },

        // port query / layanan luar -> adapter
        { provide: CompanyUserQuery, useClass: DrizzleCompanyUserQuery },
        { provide: OutletQuery, useClass: DrizzleOutletQuery },
        { provide: MemberQuery, useClass: DrizzleMemberQuery },
        { provide: UserProvisioner, useClass: BetterAuthUserProvisioner },
        { provide: PermissionCatalog, useClass: DiscoveryPermissionCatalog },
        PermissionSyncBootstrap,
        { provide: MODULE_PERMISSIONS, useValue: IDENTITY_PERMISSIONS },

        // tenant
        TenantRunner,
        { provide: TenantScope, useClass: AlsTenantScope },
        { provide: CurrentTenant, useClass: AlsCurrentTenant },
        { provide: APP_INTERCEPTOR, useClass: TenantInterceptor },

        // guard
        TenantGuard,
        PermissionGuard,
        CompanyRoleGuard,
    ],
    exports: [
        CurrentTenant,
        ResolveTenantUseCase,
        TenantRunner,
        TenantGuard,
        PermissionGuard,
        CompanyRoleGuard,
    ],
})
export class IdentityModule {}
