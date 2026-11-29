import type { INestApplication } from '@nestjs/common';
import pg from 'pg';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TENANT_HEADER } from '../shared/index.js';
import { CleanupOrphanUploadsUseCase } from '../src/modules/media/application/cleanup-orphan-uploads.use-case.js';
import { MediaReader } from '../src/modules/media/application/media-reader.js';
import type { FakeObjectStorage } from './support/fake-object-storage.js';
import { createTestAppWithStorage } from './support/create-test-app.js';
import { login } from './support/login.js';
import { provisionDatabase } from './support/provision-database.js';
import { testEnv } from './support/test-env.js';
import { pngDisguisedAsWebp, validWebp } from './support/webp-fixture.js';

/** Database sendiri, supaya tidak bergantung pada urutan spec lain (setup perusahaan hanya bisa sekali). */
const dbUrl = new URL(testEnv.DATABASE_URL);
dbUrl.pathname = '/erp_test_media';
const env = { ...testEnv, DATABASE_URL: dbUrl.toString() };

const PASSWORD = 'password-media-1';
const WEBP = 'image/webp';

describe('media (e2e)', () => {
    let app: INestApplication;
    let storage: FakeObjectStorage;
    let anon: TestAgent;
    let owner: TestAgent;
    let uploader: TestAgent;
    let viewer: TestAgent;
    let customer: TestAgent;
    let outlet = '';
    const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 2 });

    const tenant = (agent: TestAgent) => ({
        post: (path: string) => agent.post(path).set(TENANT_HEADER, outlet),
        get: (path: string) => agent.get(path).set(TENANT_HEADER, outlet),
        delete: (path: string) => agent.delete(path).set(TENANT_HEADER, outlet),
    });

    /** Alur lengkap yang dilakukan client: minta tiket, PUT ke R2 (di sini: penyimpanan palsu), lalu konfirmasi. */
    async function requestTicket(sizeBytes = 102) {
        const res = await tenant(uploader)
            .post('/api/media/uploads')
            .send({ contentType: WEBP, sizeBytes })
            .expect(201);
        return res.body.data as {
            id: string;
            upload: {
                url: string;
                method: string;
                headers: Record<string, string>;
            };
            expiresInSeconds: number;
            maxBytes: number;
        };
    }
    const keyOf = (id: string) => `media/${id}.webp`;

    beforeAll(async () => {
        await provisionDatabase(env.DATABASE_URL);
        ({ app, storage } = await createTestAppWithStorage(env));
        anon = request(app.getHttpServer()) as unknown as TestAgent;

        await anon
            .post('/api/setup')
            .send({
                companyName: 'Toko Media',
                ownerName: 'Pemilik',
                email: 'owner@media.test',
                password: PASSWORD,
            })
            .expect(201);
        owner = await login(app, 'owner@media.test', PASSWORD);
        outlet = (
            await owner.post('/api/outlets').send({ name: 'Pusat' }).expect(201)
        ).body.data.id;

        for (const [key, permissions] of [
            ['uploader', ['media:upload', 'media:read']],
            ['viewer', ['media:read']],
        ] as const) {
            await owner
                .post('/api/roles')
                .send({ key, name: key, permissions })
                .expect(201);
            await tenant(owner)
                .post('/api/tenant/members')
                .send({
                    email: `${key}@media.test`,
                    name: key,
                    password: PASSWORD,
                    roleKey: key,
                })
                .expect(201);
        }
        uploader = await login(app, 'uploader@media.test', PASSWORD);
        viewer = await login(app, 'viewer@media.test', PASSWORD);

        await anon
            .post('/api/auth/sign-up/email')
            .set('Origin', env.BETTER_AUTH_URL)
            .send({
                email: 'pelanggan@media.test',
                password: PASSWORD,
                name: 'Pelanggan',
            })
            .expect(200);
        customer = await login(app, 'pelanggan@media.test', PASSWORD);
    });

    afterAll(async () => {
        await app.close();
        await pool.end();
    });

    describe('tiket upload', () => {
        it('memberi presigned PUT dengan header wajib (tipe + cache selamanya)', async () => {
            const t = await requestTicket();
            expect(t.upload.method).toBe('PUT');
            expect(t.upload.url).toContain(keyOf(t.id));
            expect(t.upload.headers).toEqual({
                'content-type': WEBP,
                'cache-control': 'public, max-age=31536000, immutable',
            });
            expect(t.maxBytes).toBe(env.MEDIA_MAX_BYTES);
        });

        it('menolak ukuran berlebih dan format selain WebP', async () => {
            const big = await tenant(uploader)
                .post('/api/media/uploads')
                .send({ contentType: WEBP, sizeBytes: env.MEDIA_MAX_BYTES + 1 })
                .expect(413);
            expect(big.body.error).toMatchObject({
                code: 'MEDIA_TOO_LARGE',
                details: { maxBytes: env.MEDIA_MAX_BYTES },
            });
            const png = await tenant(uploader)
                .post('/api/media/uploads')
                .send({ contentType: 'image/png', sizeBytes: 100 })
                .expect(400);
            expect(png.body.error.code).toBe('VALIDATION_FAILED');
        });

        it('hanya yang punya media:upload; pelanggan dan anonim ditolak', async () => {
            const body = { contentType: WEBP, sizeBytes: 100 };
            const noPermission = await tenant(viewer)
                .post('/api/media/uploads')
                .send(body)
                .expect(403);
            expect(noPermission.body.error.code).toBe('PERMISSION_DENIED');
            const cust = await tenant(customer)
                .post('/api/media/uploads')
                .send(body)
                .expect(403);
            expect(cust.body.error.code).toBe('TENANT_ACCESS_DENIED');
            await anon.post('/api/media/uploads').send(body).expect(401);
        });
    });

    describe('konfirmasi', () => {
        it('sebelum berkas sampai di R2: 409, lalu berhasil setelah PUT; idempoten', async () => {
            const t = await requestTicket();
            const early = await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(409);
            expect(early.body.error.code).toBe('MEDIA_NOT_UPLOADED');

            storage.put(keyOf(t.id), validWebp(), WEBP);
            const ok = await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(200);
            expect(ok.body.data).toEqual({
                id: t.id,
                url: `https://cdn.toko.test/media/${t.id}.webp`,
                contentType: WEBP,
                sizeBytes: 102,
                width: 123,
                height: 77,
                createdAt: expect.any(String),
            });
            const again = await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(200);
            expect(again.body.data).toEqual(ok.body.data);
        });

        it('pengguna lain tidak bisa mengonfirmasi tiket orang (404, bukan 403)', async () => {
            const t = await requestTicket();
            storage.put(keyOf(t.id), validWebp(), WEBP);
            const res = await tenant(owner)
                .post(`/api/media/${t.id}/confirm`)
                .expect(404);
            expect(res.body.error.code).toBe('MEDIA_NOT_FOUND');
        });

        it('berkas bukan WebP (PNG berkedok WebP) ditolak dan objeknya dihapus', async () => {
            const t = await requestTicket();
            storage.put(keyOf(t.id), pngDisguisedAsWebp(), WEBP);
            const res = await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(422);
            expect(res.body.error).toMatchObject({
                code: 'MEDIA_INVALID',
                details: { reason: 'webp-header' },
            });
            expect(storage.has(keyOf(t.id))).toBe(false);
            await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(404);
        });

        it('Content-Type yang tersimpan bukan image/webp ditolak', async () => {
            const t = await requestTicket();
            storage.put(keyOf(t.id), validWebp(), 'image/png');
            const res = await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(422);
            expect(res.body.error.details).toEqual({ reason: 'content-type' });
            expect(storage.has(keyOf(t.id))).toBe(false);
        });

        it('berkas yang terunggah melebihi batas (klaim ukuran bohong) ditolak', async () => {
            const t = await requestTicket(100);
            storage.put(
                keyOf(t.id),
                new Uint8Array(env.MEDIA_MAX_BYTES + 1),
                WEBP,
            );
            const res = await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(413);
            expect(res.body.error.code).toBe('MEDIA_TOO_LARGE');
            expect(storage.has(keyOf(t.id))).toBe(false);
        });
    });

    describe('pustaka', () => {
        let readyId = '';

        it('hanya media ready yang tampil, dengan paginasi', async () => {
            const t = await requestTicket();
            storage.put(keyOf(t.id), validWebp(), WEBP);
            await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(200);
            readyId = t.id;
            const pending = await requestTicket(); // tidak dikonfirmasi

            const res = await tenant(viewer)
                .get('/api/media?perPage=100')
                .expect(200);
            const ids = res.body.data.map((m: { id: string }) => m.id);
            expect(ids).toContain(readyId);
            expect(ids).not.toContain(pending.id);
            expect(res.body.metadata).toMatchObject({ page: 1, perPage: 100 });
            await tenant(viewer).get(`/api/media/${readyId}`).expect(200);
            await tenant(viewer).get(`/api/media/${pending.id}`).expect(404);
        });

        it('melihat pustaka butuh media:read', async () => {
            await tenant(customer).get('/api/media').expect(403);
            await anon.get('/api/media').expect(401);
        });

        it('MediaReader (untuk modul lain) memberi URL untuk media ready saja, satu query', async () => {
            const reader = app.get(MediaReader);
            const found = await reader.findByIds([
                readyId,
                null,
                undefined,
                'tidak-ada',
            ]);
            expect([...found.keys()]).toEqual([readyId]);
            expect(found.get(readyId)).toEqual({
                id: readyId,
                url: `https://cdn.toko.test/media/${readyId}.webp`,
                width: 123,
                height: 77,
            });
            expect((await reader.findByIds([])).size).toBe(0);
        });
    });

    describe('hapus', () => {
        it('butuh media:delete; menghapus baris dan objek', async () => {
            const t = await requestTicket();
            storage.put(keyOf(t.id), validWebp(), WEBP);
            await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(200);

            await tenant(uploader).delete(`/api/media/${t.id}`).expect(403);
            await tenant(owner).delete(`/api/media/${t.id}`).expect(204);
            expect(storage.has(keyOf(t.id))).toBe(false);
            await tenant(owner).delete(`/api/media/${t.id}`).expect(404);
        });

        it('media yang masih dipakai tabel lain (FK restrict) tidak bisa dihapus dan objeknya aman', async () => {
            // meniru modul lain yang memakai mediaIdColumn()
            await pool.query(
                'create table if not exists test_media_ref (media_id text references media(id) on delete restrict)',
            );
            const t = await requestTicket();
            storage.put(keyOf(t.id), validWebp(), WEBP);
            await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(200);
            await pool.query('insert into test_media_ref values ($1)', [t.id]);

            const res = await tenant(owner)
                .delete(`/api/media/${t.id}`)
                .expect(409);
            expect(res.body.error.code).toBe('MEDIA_IN_USE');
            expect(storage.has(keyOf(t.id))).toBe(true);
            await tenant(owner).get(`/api/media/${t.id}`).expect(200);

            await pool.query('delete from test_media_ref');
            await tenant(owner).delete(`/api/media/${t.id}`).expect(204);
        });
    });

    describe('pembersihan upload yatim', () => {
        it('membuang pending yang lewat TTL (baris + objek), pending baru dibiarkan', async () => {
            const stale = await requestTicket();
            storage.put(keyOf(stale.id), validWebp(), WEBP);
            const fresh = await requestTicket();
            await pool.query(
                "update media set created_at = now() - interval '2 hours' where id = $1",
                [stale.id],
            );

            const removed = await app.get(CleanupOrphanUploadsUseCase).execute();
            expect(removed).toBe(1);
            expect(storage.has(keyOf(stale.id))).toBe(false);
            const rows = await pool.query(
                'select id from media where id = any($1)',
                [[stale.id, fresh.id]],
            );
            expect(rows.rows).toEqual([{ id: fresh.id }]);
        });

        it('tidak menyentuh media ready sekalipun sudah lama', async () => {
            const t = await requestTicket();
            storage.put(keyOf(t.id), validWebp(), WEBP);
            await tenant(uploader)
                .post(`/api/media/${t.id}/confirm`)
                .expect(200);
            await pool.query(
                "update media set created_at = now() - interval '30 days' where id = $1",
                [t.id],
            );
            await app.get(CleanupOrphanUploadsUseCase).execute();
            await tenant(owner).get(`/api/media/${t.id}`).expect(200);
        });
    });
});
