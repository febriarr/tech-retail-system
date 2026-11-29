import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TENANT_HEADER } from '../shared/index.js';
import { createTestApp } from './support/create-test-app.js';
import { login } from './support/login.js';
import { testEnv } from './support/test-env.js';

const OWNER = { email: 'owner@toko.test', password: 'owner-password-1' };

describe('identity (e2e)', () => {
    let app: INestApplication;
    let anon: TestAgent;
    let owner: TestAgent;
    let outletA = '';
    let outletB = '';
    let cashierRoleId = '';

    const env = testEnv;
    const signIn = (email: string, password: string) =>
        login(app, email, password);

    beforeAll(async () => {
        app = await createTestApp();
        anon = request(app.getHttpServer()) as unknown as TestAgent;
    });

    afterAll(async () => {
        await app.close();
    });

    describe('setup', () => {
        it('belum disetup, rute terlindungi menolak tanpa login', async () => {
            await anon
                .get('/api/setup')
                .expect(200, { success: true, data: { isSetup: false } });
            await anon.get('/api/me').expect(401);
        });

        it('outlet belum bisa dibuat sebelum setup', async () => {
            // dibuktikan setelah login owner; di sini cukup memastikan setup menolak input buruk
            const res = await anon
                .post('/api/setup')
                .send({ email: 'x' })
                .expect(400);
            expect(res.body.error.code).toBe('VALIDATION_FAILED');
        });

        it('setup berhasil sekali, kedua kali ditolak', async () => {
            await anon
                .post('/api/setup')
                .send({
                    companyName: 'Toko Test',
                    ownerName: 'Pemilik',
                    ...OWNER,
                })
                .expect(201, { success: true, data: { isSetup: true } });
            const again = await anon
                .post('/api/setup')
                .send({
                    companyName: 'Lain',
                    ownerName: 'Lain',
                    email: 'lain@toko.test',
                    password: 'password-lain-1',
                })
                .expect(409);
            expect(again.body.error.code).toBe('COMPANY_ALREADY_SETUP');
            await anon
                .get('/api/setup')
                .expect(200, { success: true, data: { isSetup: true } });
        });

        it('owner bisa login dan terdeteksi sebagai owner', async () => {
            owner = await signIn(OWNER.email, OWNER.password);
            const me = await owner.get('/api/me').expect(200);
            expect(me.body.data.companyRole).toBe('owner');
            expect(me.body.data.outlets).toEqual([]);
            const company = await owner.get('/api/company').expect(200);
            expect(company.body.data.name).toBe('Toko Test');
        });
    });

    describe('sign-up publik tidak bisa menjadi owner', () => {
        it('companyRole tidak bisa diisi dari sign-up', async () => {
            await anon
                .post('/api/auth/sign-up/email')
                .set('Origin', env.BETTER_AUTH_URL)
                .send({
                    email: 'nakal@toko.test',
                    password: 'password-nakal-1',
                    name: 'Nakal',
                    companyRole: 'owner',
                });
            const nakal = await request
                .agent(app.getHttpServer())
                .post('/api/auth/sign-in/email')
                .set('Origin', env.BETTER_AUTH_URL)
                .send({
                    email: 'nakal@toko.test',
                    password: 'password-nakal-1',
                });
            if (nakal.status === 200) {
                const agent = request.agent(app.getHttpServer());
                await agent
                    .post('/api/auth/sign-in/email')
                    .set('Origin', env.BETTER_AUTH_URL)
                    .send({
                        email: 'nakal@toko.test',
                        password: 'password-nakal-1',
                    });
                const me = await agent.get('/api/me').expect(200);
                expect(me.body.data.companyRole).toBeNull();
                await agent
                    .post('/api/outlets')
                    .send({ name: 'Hack' })
                    .expect(403);
            }
        });

        it('endpoint HTTP plugin organization dimatikan', async () => {
            const res = await owner
                .post('/api/auth/organization/create')
                .set('Origin', env.BETTER_AUTH_URL)
                .send({ name: 'X', slug: 'x' });
            expect(res.status).toBe(404);
        });
    });

    describe('outlet', () => {
        it('owner membuat outlet; slug dibuat otomatis & unik', async () => {
            const a = await owner
                .post('/api/outlets')
                .send({ name: 'Outlet Pusat' })
                .expect(201);
            const b = await owner
                .post('/api/outlets')
                .send({ name: 'Outlet Pusat' })
                .expect(201);
            expect(a.body.data.slug).toBe('outlet-pusat');
            expect(b.body.data.slug).toBe('outlet-pusat-2');
            outletA = a.body.data.id;
            outletB = b.body.data.id;
            const dup = await owner
                .post('/api/outlets')
                .send({ name: 'Lain', slug: 'outlet-pusat' })
                .expect(409);
            expect(dup.body.error.code).toBe('OUTLET_SLUG_TAKEN');
        });

        it('owner melihat semua outlet tanpa diundang', async () => {
            const me = await owner.get('/api/me').expect(200);
            expect(
                me.body.data.outlets.map((o: { id: string }) => o.id).sort(),
            ).toEqual([outletA, outletB].sort());
            const t = await owner
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(200);
            expect(t.body.data).toMatchObject({
                viaCompany: true,
                permissions: ['*'],
            });
        });

        it('konteks outlet tidak bocor antar request bersamaan', async () => {
            const calls = Array.from({ length: 20 }, (_, i) => {
                const id = i % 2 === 0 ? outletA : outletB;
                return owner
                    .get('/api/tenant')
                    .set(TENANT_HEADER, id)
                    .then((r) => [id, r.body.data.id]);
            });
            for (const [expected, actual] of await Promise.all(calls)) {
                expect(actual).toBe(expected);
            }
        });

        it('header outlet wajib & divalidasi', async () => {
            const none = await owner.get('/api/tenant').expect(400);
            expect(none.body.error.code).toBe('TENANT_REQUIRED');
            const bad = await owner
                .get('/api/tenant')
                .set(TENANT_HEADER, 'tidak-ada')
                .expect(404);
            expect(bad.body.error.code).toBe('TENANT_NOT_FOUND');
        });
    });

    describe('permission & role dinamis', () => {
        it('katalog memuat permission dari kode', async () => {
            const res = await owner.get('/api/permissions').expect(200);
            const keys = res.body.data.map((p: { key: string }) => p.key);
            expect(keys).toEqual(
                expect.arrayContaining([
                    'member:read',
                    'member:create',
                    'member:update',
                    'member:delete',
                ]),
            );
        });

        it('permission baru dari frontend tanpa ubah kode', async () => {
            const created = await owner
                .post('/api/permissions')
                .send({
                    key: 'report.sales:view',
                    description: 'Melihat laporan penjualan',
                })
                .expect(201);
            expect(created.body.data).toMatchObject({
                group: 'custom',
                isSystem: false,
            });
            const dup = await owner
                .post('/api/permissions')
                .send({ key: 'report.sales:view', description: 'dup' })
                .expect(409);
            expect(dup.body.error.code).toBe('PERMISSION_KEY_TAKEN');
            await owner
                .post('/api/permissions')
                .send({ key: 'Salah Format', description: 'x' })
                .expect(400);
        });

        it('permission bawaan kode tidak bisa dihapus', async () => {
            const res = await owner
                .delete('/api/permissions/member:read')
                .expect(409);
            expect(res.body.error.code).toBe('PERMISSION_IMMUTABLE');
        });

        it('owner & super_admin tampil sebagai role bawaan "*" dan tidak bisa diubah', async () => {
            const roles = await owner.get('/api/roles').expect(200);
            const system = roles.body.data.filter(
                (r: { isSystem: boolean }) => r.isSystem,
            );
            expect(system.map((r: { key: string }) => r.key)).toEqual([
                'owner',
                'super_admin',
            ]);
            expect(
                system.every(
                    (r: { permissions: string[] }) => r.permissions[0] === '*',
                ),
            ).toBe(true);
            for (const key of ['owner', 'super_admin']) {
                const patch = await owner
                    .patch(`/api/roles/${key}`)
                    .send({ name: 'Nama Baru' })
                    .expect(403);
                expect(patch.body.error.code).toBe('ROLE_IMMUTABLE');
                await owner
                    .put(`/api/roles/${key}/permissions`)
                    .send({ permissions: [] })
                    .expect(403);
                await owner.delete(`/api/roles/${key}`).expect(403);
            }
        });

        it('kunci role dicadangkan / permission tak dikenal ditolak', async () => {
            const reserved = await owner
                .post('/api/roles')
                .send({ key: 'owner', name: 'Owner palsu', permissions: [] })
                .expect(400);
            expect(reserved.body.error.code).toBe('ROLE_KEY_RESERVED');
            const unknown = await owner
                .post('/api/roles')
                .send({
                    key: 'ngawur',
                    name: 'Ngawur',
                    permissions: ['tidak:ada'],
                })
                .expect(404);
            expect(unknown.body.error.code).toBe('PERMISSION_NOT_FOUND');
        });

        it('membuat role kasir lalu role manager', async () => {
            const cashier = await owner
                .post('/api/roles')
                .send({
                    key: 'cashier',
                    name: 'Kasir',
                    permissions: ['report.sales:view'],
                })
                .expect(201);
            cashierRoleId = cashier.body.data.id;
            await owner
                .post('/api/roles')
                .send({
                    key: 'manager',
                    name: 'Manager',
                    permissions: [
                        'member:read',
                        'member:create',
                        'member:update',
                        'report.sales:view',
                    ],
                })
                .expect(201);
            await owner
                .post('/api/roles')
                .send({
                    key: 'boss',
                    name: 'Boss',
                    permissions: [
                        'member:read',
                        'member:create',
                        'member:update',
                        'member:delete',
                    ],
                })
                .expect(201);
            const dup = await owner
                .post('/api/roles')
                .send({ key: 'cashier', name: 'Kasir Lagi', permissions: [] })
                .expect(409);
            expect(dup.body.error.code).toBe('ROLE_KEY_TAKEN');
        });
    });

    describe('anggota outlet', () => {
        let cashier: TestAgent;
        let manager: TestAgent;
        let cashierMemberId = '';

        it('owner membuat akun staf langsung di outlet A', async () => {
            const res = await owner
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({
                    email: 'Kasir@Toko.test',
                    name: 'Kasir Satu',
                    password: 'kasir-password-1',
                    roleKey: 'cashier',
                })
                .expect(201);
            expect(res.body.data).toMatchObject({
                email: 'kasir@toko.test',
                roleKey: 'cashier',
            });
            cashierMemberId = res.body.data.id;
            await owner
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({
                    email: 'manager@toko.test',
                    name: 'Manager',
                    password: 'manager-password-1',
                    roleKey: 'manager',
                })
                .expect(201);
            cashier = await signIn('kasir@toko.test', 'kasir-password-1');
            manager = await signIn('manager@toko.test', 'manager-password-1');
        });

        it('anggota ganda & role tak dikenal ditolak', async () => {
            const dup = await owner
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({ email: 'kasir@toko.test', roleKey: 'cashier' })
                .expect(409);
            expect(dup.body.error.code).toBe('MEMBER_EXISTS');
            const role = await owner
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({ email: 'kasir@toko.test', roleKey: 'tidak-ada' })
                .expect(404);
            expect(role.body.error.code).toBe('ROLE_NOT_FOUND');
            const nouser = await owner
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({ email: 'hantu@toko.test', roleKey: 'cashier' })
                .expect(404);
            expect(nouser.body.error.code).toBe('USER_NOT_FOUND');
        });

        it('staf hanya melihat outletnya, dengan permission dari role', async () => {
            const me = await cashier.get('/api/me').expect(200);
            expect(me.body.data.companyRole).toBeNull();
            expect(me.body.data.outlets).toHaveLength(1);
            expect(me.body.data.outlets[0]).toMatchObject({
                id: outletA,
                role: 'cashier',
                viaCompany: false,
            });
            const t = await cashier
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(200);
            expect(t.body.data.permissions).toEqual(['report.sales:view']);
        });

        it('isolasi outlet: bukan anggota outlet B', async () => {
            const res = await cashier
                .get('/api/tenant')
                .set(TENANT_HEADER, outletB)
                .expect(403);
            expect(res.body.error.code).toBe('TENANT_ACCESS_DENIED');
        });

        it('rute perusahaan tertutup untuk staf', async () => {
            for (const path of [
                '/api/roles',
                '/api/permissions',
                '/api/outlets',
            ]) {
                const res = await cashier.get(path).expect(403);
                expect(res.body.error.code).toBe('COMPANY_ROLE_FORBIDDEN');
            }
            await cashier
                .post('/api/outlets')
                .send({ name: 'Hack' })
                .expect(403);
        });

        it('permission dicek per request; berubah seketika tanpa restart saat role diedit', async () => {
            const denied = await cashier
                .get('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .expect(403);
            expect(denied.body.error).toMatchObject({
                code: 'PERMISSION_DENIED',
                details: { required: ['member:read'] },
            });

            await owner
                .put(`/api/roles/${cashierRoleId}/permissions`)
                .send({ permissions: ['report.sales:view', 'member:read'] })
                .expect(200);
            const list = await cashier
                .get('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .expect(200);
            expect(list.body.data).toHaveLength(2);

            await owner
                .put(`/api/roles/${cashierRoleId}/permissions`)
                .send({ permissions: ['report.sales:view'] })
                .expect(200);
            await cashier
                .get('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .expect(403);
        });

        it('anti naik-pangkat: manager tidak bisa memberi role di atasnya', async () => {
            const res = await manager
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({
                    email: 'staf-baru@toko.test',
                    name: 'Staf Baru',
                    password: 'staf-password-1',
                    roleKey: 'boss',
                });
            expect(res.status).toBe(403);
            expect(res.body.error.code).toBe('ROLE_ESCALATION');
            expect(res.body.error.details.missing).toEqual(['member:delete']);
        });

        it('manager boleh memberi role yang tercakup permission-nya, tapi tidak mengubah dirinya', async () => {
            const ok = await manager
                .post('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .send({
                    email: 'kasir2@toko.test',
                    name: 'Kasir Dua',
                    password: 'kasir2-password-1',
                    roleKey: 'cashier',
                })
                .expect(201);
            expect(ok.body.data.roleKey).toBe('cashier');

            const members = await manager
                .get('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .expect(200);
            const self = members.body.data.find(
                (m: { email: string }) => m.email === 'manager@toko.test',
            );
            const res = await manager
                .patch(`/api/tenant/members/${self.id}`)
                .set(TENANT_HEADER, outletA)
                .send({ roleKey: 'cashier' })
                .expect(403);
            expect(res.body.error.code).toBe('MEMBER_SELF_CHANGE');
        });

        it('manager tidak bisa mengeluarkan anggota ber-role lebih tinggi / tanpa izin delete', async () => {
            await manager
                .delete(`/api/tenant/members/${cashierMemberId}`)
                .set(TENANT_HEADER, outletA)
                .expect(403);
        });

        it('role yang masih dipakai tidak bisa dihapus', async () => {
            const res = await owner
                .delete(`/api/roles/${cashierRoleId}`)
                .expect(409);
            expect(res.body.error.code).toBe('ROLE_IN_USE');
        });

        it('owner memindah & mengeluarkan anggota, lalu role bisa dihapus', async () => {
            const members = await owner
                .get('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .expect(200);
            for (const m of members.body.data.filter(
                (x: { roleKey: string }) => x.roleKey === 'cashier',
            )) {
                await owner
                    .delete(`/api/tenant/members/${m.id}`)
                    .set(TENANT_HEADER, outletA)
                    .expect(204);
            }
            await owner.delete(`/api/roles/${cashierRoleId}`).expect(204);
            await cashier
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(403);
        });
    });

    describe('outlet nonaktif & super_admin', () => {
        it('outlet suspended menutup staf, tidak menutup owner', async () => {
            await owner
                .patch(`/api/outlets/${outletA}`)
                .send({ status: 'suspended' })
                .expect(200);
            const manager = await signIn(
                'manager@toko.test',
                'manager-password-1',
            );
            const res = await manager
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(403);
            expect(res.body.error.code).toBe('TENANT_SUSPENDED');
            const me = await manager.get('/api/me').expect(200);
            expect(me.body.data.outlets).toEqual([]);
            await owner
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(200);
            await owner
                .patch(`/api/outlets/${outletA}`)
                .send({ status: 'active' })
                .expect(200);
            await manager
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(200);
        });

        it('owner mengangkat super_admin: semua outlet + semua permission; owner tak bisa diubah', async () => {
            const manager = await signIn(
                'manager@toko.test',
                'manager-password-1',
            );
            const meBefore = await manager.get('/api/me').expect(200);
            const managerId = meBefore.body.data.user.id;
            await manager
                .put(`/api/company/users/${managerId}/role`)
                .send({ role: 'super_admin' })
                .expect(403);

            await owner
                .put(`/api/company/users/${managerId}/role`)
                .send({ role: 'super_admin' })
                .expect(204);
            const me = await manager.get('/api/me').expect(200);
            expect(me.body.data.companyRole).toBe('super_admin');
            expect(me.body.data.outlets).toHaveLength(2);
            const t = await manager
                .get('/api/tenant')
                .set(TENANT_HEADER, outletB)
                .expect(200);
            expect(t.body.data.permissions).toEqual(['*']);
            await manager.get('/api/roles').expect(200);
            // super_admin tidak boleh mengangkat super_admin lain (hanya owner)
            await manager
                .put(`/api/company/users/${managerId}/role`)
                .send({ role: null })
                .expect(403);

            const ownerMe = await owner.get('/api/me').expect(200);
            const res = await owner
                .put(`/api/company/users/${ownerMe.body.data.user.id}/role`)
                .send({ role: null })
                .expect(403);
            expect(res.body.error.code).toBe('COMPANY_ROLE_FORBIDDEN');

            await owner
                .put(`/api/company/users/${managerId}/role`)
                .send({ role: null })
                .expect(204);
            const after = await manager.get('/api/me').expect(200);
            expect(after.body.data.companyRole).toBeNull();
        });
    });

    describe('amplop respons', () => {
        it('sukses dibungkus { success, data } tanpa metadata bila tidak ada', async () => {
            const res = await anon.get('/api/setup').expect(200);
            expect(res.body).toEqual({
                success: true,
                data: { isSetup: true },
            });
        });

        it('204 tanpa isi tetap 204', async () => {
            const created = await owner
                .post('/api/permissions')
                .send({ key: 'tmp.amplop:test', description: 'Sementara' })
                .expect(201);
            expect(created.body.success).toBe(true);
            const res = await owner
                .delete('/api/permissions/tmp.amplop:test')
                .expect(204);
            expect(res.text).toBe('');
        });

        it('gagal dibungkus { success: false, error }', async () => {
            const res = await anon.get('/api/me').expect(401);
            expect(res.body.success).toBe(false);
            expect(res.body.error.code).toBe('HTTP_401');
            const invalid = await anon.post('/api/setup').send({}).expect(400);
            expect(invalid.body).toMatchObject({
                success: false,
                error: { code: 'VALIDATION_FAILED' },
            });
        });

        it('rute Better Auth tidak ikut dibungkus', async () => {
            const res = await request(app.getHttpServer())
                .post('/api/auth/sign-in/email')
                .set('Origin', env.BETTER_AUTH_URL)
                .send({ email: OWNER.email, password: OWNER.password })
                .expect(200);
            expect(res.body).not.toHaveProperty('success');
            expect(res.body).toHaveProperty('user');
        });

        it('daftar berhalaman membawa metadata', async () => {
            const page1 = await owner
                .get('/api/company/users?perPage=2&page=1')
                .expect(200);
            expect(page1.body.success).toBe(true);
            expect(page1.body.data).toHaveLength(2);
            const { total, totalPages } = page1.body.metadata;
            expect(page1.body.metadata).toMatchObject({ page: 1, perPage: 2 });
            expect(totalPages).toBe(Math.ceil(total / 2));

            const last = await owner
                .get(`/api/company/users?perPage=2&page=${totalPages}`)
                .expect(200);
            expect(last.body.data.length).toBeGreaterThan(0);
            await owner.get('/api/company/users?perPage=1000').expect(400);
        });
    });

    describe('pelanggan online (user global, tidak terikat outlet)', () => {
        let customer: TestAgent;
        let customerId = '';
        const storefront = 'http://localhost:3001';

        it('sign-up dari storefront (origin terpisah) membuat pelanggan', async () => {
            await anon
                .post('/api/auth/sign-up/email')
                .set('Origin', storefront)
                .send({
                    email: 'pelanggan@mail.test',
                    password: 'pelanggan-password-1',
                    name: 'Pelanggan Online',
                })
                .expect(200);
            customer = await signIn(
                'pelanggan@mail.test',
                'pelanggan-password-1',
            );
            const me = await customer.get('/api/me').expect(200);
            expect(me.body.data).toMatchObject({
                companyRole: null,
                outlets: [],
            });
            customerId = me.body.data.user.id;
        });

        it('CORS: storefront diizinkan dengan kredensial, origin lain tidak', async () => {
            const ok = await anon
                .options('/api/me')
                .set('Origin', storefront)
                .set('Access-Control-Request-Method', 'GET')
                .expect(204);
            expect(ok.headers['access-control-allow-origin']).toBe(storefront);
            expect(ok.headers['access-control-allow-credentials']).toBe('true');
            const other = await anon
                .options('/api/me')
                .set('Origin', 'http://evil.test')
                .set('Access-Control-Request-Method', 'GET');
            expect(
                other.headers['access-control-allow-origin'],
            ).toBeUndefined();
        });

        it('pelanggan tidak punya akses outlet maupun rute perusahaan', async () => {
            const tenant = await customer
                .get('/api/tenant')
                .set(TENANT_HEADER, outletA)
                .expect(403);
            expect(tenant.body.error.code).toBe('TENANT_ACCESS_DENIED');
            await customer.get('/api/company/users').expect(403);
            await customer.get('/api/outlets').expect(403);
            await customer.get('/api/roles').expect(403);
            await customer
                .get('/api/tenant/members')
                .set(TENANT_HEADER, outletA)
                .expect(403);
        });

        it('owner menemukan pelanggan lewat pencarian: tanpa peran, tanpa outlet', async () => {
            const res = await owner
                .get('/api/company/users?q=pelanggan')
                .expect(200);
            expect(res.body.data).toEqual([
                {
                    id: customerId,
                    name: 'Pelanggan Online',
                    email: 'pelanggan@mail.test',
                    companyRole: null,
                    outletCount: 0,
                },
            ]);
        });
    });
});
