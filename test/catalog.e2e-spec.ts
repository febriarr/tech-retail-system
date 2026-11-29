import type { INestApplication } from '@nestjs/common';
import pg from 'pg';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TENANT_HEADER } from '../shared/index.js';
import { CatalogReader } from '../src/modules/catalog/index.js';
import type { FakeObjectStorage } from './support/fake-object-storage.js';
import { createTestAppWithStorage } from './support/create-test-app.js';
import { login } from './support/login.js';
import { provisionDatabase } from './support/provision-database.js';
import { testEnv } from './support/test-env.js';
import { validWebp } from './support/webp-fixture.js';

/** Database sendiri: setup perusahaan hanya bisa sekali, jadi tidak berbagi dengan spec lain. */
const dbUrl = new URL(testEnv.DATABASE_URL);
dbUrl.pathname = '/erp_test_catalog';
const env = { ...testEnv, DATABASE_URL: dbUrl.toString() };

const PASSWORD = 'password-katalog-1';
const MASTER = [
    'category:read',
    'category:create',
    'category:update',
    'category:delete',
    'brand:read',
    'brand:create',
    'brand:update',
    'brand:delete',
    'attribute:read',
    'attribute:create',
    'attribute:update',
    'attribute:delete',
    'product:read',
    'product:create',
    'product:update',
    'product:delete',
    'variant:create',
    'variant:update',
    'variant:delete',
];
const ROLES = {
    /** Mengelola katalog, tetapi TIDAK boleh mengubah harga dasar. */
    merch: MASTER,
    pricing: ['product:read', 'variant:update', 'price:update'],
    outletmgr: ['product:read', 'price:override', 'visibility:update'],
    priceonly: ['product:read', 'price:override'],
};

interface Created {
    id: string;
}

describe('catalog (e2e)', () => {
    let app: INestApplication;
    let storage: FakeObjectStorage;
    let anon: TestAgent;
    const agents: Record<string, TestAgent> = {};
    let outletA = '';
    let outletB = '';
    const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 2 });

    /** Agent + header outlet aktif. */
    const at = (agent: TestAgent, outlet: string) => ({
        get: (path: string) => agent.get(path).set(TENANT_HEADER, outlet),
        post: (path: string) => agent.post(path).set(TENANT_HEADER, outlet),
        patch: (path: string) => agent.patch(path).set(TENANT_HEADER, outlet),
        delete: (path: string) => agent.delete(path).set(TENANT_HEADER, outlet),
    });
    const owner = () => at(agents['owner'] as TestAgent, outletA);
    const merch = () => at(agents['merch'] as TestAgent, outletA);
    const pricing = () => at(agents['pricing'] as TestAgent, outletA);
    const mgr = () => at(agents['outletmgr'] as TestAgent, outletA);
    const priceOnly = () => at(agents['priceonly'] as TestAgent, outletA);

    // id yang dibawa antar skenario
    let root: Created, ponsel: Created, accPonsel: Created, other: Created;
    let apple: Created;
    let warna: { id: string; values: Record<string, string> };
    let kapasitas: { id: string; values: Record<string, string> };
    let iphone: { id: string; variants: Record<string, string> };
    let kabel: { id: string; variantId: string };
    let voucher: Created;
    let draftProduct: Created;

    const variant = (sku: string, over: Record<string, unknown> = {}) => ({
        sku,
        price: 100_000,
        weightGrams: 300,
        ...over,
    });
    const byName = (list: Array<{ id: string; value: string }>) =>
        Object.fromEntries(list.map((v) => [v.value, v.id]));

    beforeAll(async () => {
        await provisionDatabase(env.DATABASE_URL);
        ({ app, storage } = await createTestAppWithStorage(env));
        anon = request(app.getHttpServer()) as unknown as TestAgent;
        await anon
            .post('/api/setup')
            .send({
                companyName: 'Toko Katalog',
                ownerName: 'Pemilik',
                email: 'owner@katalog.test',
                password: PASSWORD,
            })
            .expect(201);
        agents['owner'] = await login(app, 'owner@katalog.test', PASSWORD);
        const ownerAgent = agents['owner'];
        outletA = (
            await ownerAgent
                .post('/api/outlets')
                .send({ name: 'Pusat' })
                .expect(201)
        ).body.data.id;
        outletB = (
            await ownerAgent
                .post('/api/outlets')
                .send({ name: 'Cabang' })
                .expect(201)
        ).body.data.id;

        for (const [key, permissions] of Object.entries(ROLES)) {
            await ownerAgent
                .post('/api/roles')
                .send({ key, name: key, permissions })
                .expect(201);
            await owner()
                .post('/api/tenant/members')
                .send({
                    email: `${key}@katalog.test`,
                    name: key,
                    password: PASSWORD,
                    roleKey: key,
                })
                .expect(201);
            agents[key] = await login(app, `${key}@katalog.test`, PASSWORD);
        }
        await anon
            .post('/api/auth/sign-up/email')
            .set('Origin', env.BETTER_AUTH_URL)
            .send({
                email: 'pelanggan@katalog.test',
                password: PASSWORD,
                name: 'Pelanggan',
            })
            .expect(200);
        agents['customer'] = await login(
            app,
            'pelanggan@katalog.test',
            PASSWORD,
        );
    });

    afterAll(async () => {
        await app.close();
        await pool.end();
    });

    describe('kategori (pohon dengan parent)', () => {
        it('membuat pohon 3 tingkat; slug unik dengan akhiran angka', async () => {
            const make = async (name: string, parentId?: string) =>
                (
                    await merch()
                        .post('/api/catalog/categories')
                        .send({ name, parentId })
                        .expect(201)
                ).body.data;
            root = await make('Elektronik');
            ponsel = await make('Ponsel', root.id);
            accPonsel = await make('Aksesoris Ponsel', ponsel.id);
            other = await make('Aksesoris', root.id);
            const dup = await make('Elektronik');
            expect(dup.slug).toBe('elektronik-2');
            expect(accPonsel).toMatchObject({
                parentId: ponsel.id,
                slug: 'aksesoris-ponsel',
                image: null,
            });
            await merch()
                .delete(`/api/catalog/categories/${dup.id}`)
                .expect(204);

            const list = await merch()
                .get('/api/catalog/categories')
                .expect(200);
            expect(
                list.body.data.map((c: { slug: string }) => c.slug).sort(),
            ).toEqual([
                'aksesoris',
                'aksesoris-ponsel',
                'elektronik',
                'ponsel',
            ]);
        });

        it('menolak lingkaran, parent tak dikenal, dan menghapus kategori yang masih berisi', async () => {
            const cycle = await merch()
                .patch(`/api/catalog/categories/${root.id}`)
                .send({ parentId: accPonsel.id })
                .expect(400);
            expect(cycle.body.error.code).toBe('CATEGORY_CYCLE');
            await merch()
                .patch(`/api/catalog/categories/${ponsel.id}`)
                .send({ parentId: ponsel.id })
                .expect(400);
            const missing = await merch()
                .post('/api/catalog/categories')
                .send({ name: 'Yatim', parentId: 'tidak-ada' })
                .expect(404);
            expect(missing.body.error.code).toBe('CATEGORY_NOT_FOUND');
            const inUse = await merch()
                .delete(`/api/catalog/categories/${root.id}`)
                .expect(409);
            expect(inUse.body.error.code).toBe('CATEGORY_IN_USE');
        });

        it('memindahkan kategori ke atas (jadi kategori utama) dan mengembalikannya', async () => {
            const up = await merch()
                .patch(`/api/catalog/categories/${other.id}`)
                .send({ parentId: null })
                .expect(200);
            expect(up.body.data.parentId).toBeNull();
            await merch()
                .patch(`/api/catalog/categories/${other.id}`)
                .send({ parentId: root.id, name: 'Aksesoris Umum' })
                .expect(200);
            const back = await merch()
                .get('/api/catalog/categories')
                .expect(200);
            const moved = back.body.data.find(
                (c: Created) => c.id === other.id,
            );
            expect(moved).toMatchObject({
                parentId: root.id,
                name: 'Aksesoris Umum',
                slug: 'aksesoris',
            });
        });

        it('pelanggan dan pengguna tanpa permission ditolak', async () => {
            await at(agents['customer'] as TestAgent, outletA)
                .get('/api/catalog/categories')
                .expect(403);
            const noPerm = await at(agents['pricing'] as TestAgent, outletA)
                .get('/api/catalog/categories')
                .expect(403);
            expect(noPerm.body.error.code).toBe('PERMISSION_DENIED');
        });
    });

    describe('brand', () => {
        it('nama brand unik (tidak peka huruf besar/kecil lewat slug)', async () => {
            apple = (
                await merch()
                    .post('/api/catalog/brands')
                    .send({ name: 'Apple' })
                    .expect(201)
            ).body.data;
            expect(apple).toMatchObject({ slug: 'apple', logo: null });
            const dup = await merch()
                .post('/api/catalog/brands')
                .send({ name: 'APPLE' })
                .expect(409);
            expect(dup.body.error.code).toBe('BRAND_EXISTS');
            const renamed = await merch()
                .patch(`/api/catalog/brands/${apple.id}`)
                .send({ name: 'Apple Inc' })
                .expect(200);
            expect(renamed.body.data.slug).toBe('apple-inc');
            await merch()
                .patch(`/api/catalog/brands/${apple.id}`)
                .send({ name: 'Apple' })
                .expect(200);
            expect(
                (await merch().get('/api/catalog/brands').expect(200)).body
                    .data,
            ).toHaveLength(1);
        });
    });

    describe('atribut dan nilainya', () => {
        it('membuat atribut dengan nilai, menambah/mengubah/menolak nilai kembar', async () => {
            const w = (
                await merch()
                    .post('/api/catalog/attributes')
                    .send({ name: 'Warna', values: ['Hitam', 'Putih'] })
                    .expect(201)
            ).body.data;
            const k = (
                await merch()
                    .post('/api/catalog/attributes')
                    .send({ name: 'Kapasitas', values: ['128GB'] })
                    .expect(201)
            ).body.data;
            const withNew = (
                await merch()
                    .post(`/api/catalog/attributes/${k.id}/values`)
                    .send({ value: '256GB' })
                    .expect(201)
            ).body.data;
            warna = { id: w.id, values: byName(w.values) };
            kapasitas = { id: k.id, values: byName(withNew.values) };
            expect(
                withNew.values.map((v: { value: string }) => v.value),
            ).toEqual(['128GB', '256GB']);

            const dupName = await merch()
                .post('/api/catalog/attributes')
                .send({ name: 'Warna' })
                .expect(409);
            expect(dupName.body.error.code).toBe('ATTRIBUTE_EXISTS');
            const dupValue = await merch()
                .post(`/api/catalog/attributes/${k.id}/values`)
                .send({ value: '256GB' })
                .expect(409);
            expect(dupValue.body.error.code).toBe('ATTRIBUTE_VALUE_EXISTS');
            await merch()
                .patch(
                    `/api/catalog/attributes/${k.id}/values/${kapasitas.values['256GB']}`,
                )
                .send({ value: '256 GB' })
                .expect(200);
            await merch()
                .patch(
                    `/api/catalog/attributes/${k.id}/values/${kapasitas.values['256 GB'] ?? kapasitas.values['256GB']}`,
                )
                .send({ value: '256GB' })
                .expect(200);
            await merch()
                .patch(`/api/catalog/attributes/${k.id}/values/tidak-ada`)
                .send({ value: 'x' })
                .expect(404);
            const tooFew = await merch()
                .post('/api/catalog/attributes')
                .send({ name: 'X', values: ['a', 'a'] })
                .expect(400);
            expect(tooFew.body.error.code).toBe('VALIDATION_FAILED');
        });
    });

    describe('membuat produk beserta varian', () => {
        it('membuat draft dengan 3 varian; opsi berurutan sesuai atribut produk; berat + dimensi tersimpan', async () => {
            const res = await merch()
                .post('/api/catalog/products')
                .send({
                    name: 'iPhone X',
                    description: 'Ponsel',
                    attributeIds: [warna.id, kapasitas.id],
                    variants: [
                        variant('IPX-BLK-128', {
                            price: 10_000_000,
                            weightGrams: 200,
                            lengthCm: 15,
                            widthCm: 8,
                            heightCm: 2,
                            optionValueIds: [
                                warna.values['Hitam'],
                                kapasitas.values['128GB'],
                            ],
                        }),
                        variant('IPX-BLK-256', {
                            price: 12_000_000,
                            weightGrams: 0,
                            optionValueIds: [
                                warna.values['Hitam'],
                                kapasitas.values['256GB'],
                            ],
                        }),
                        // urutan opsi sengaja dibalik
                        variant('IPX-WHT-256', {
                            price: 12_500_000,
                            weightGrams: 200,
                            optionValueIds: [
                                kapasitas.values['256GB'],
                                warna.values['Putih'],
                            ],
                        }),
                    ],
                })
                .expect(201);
            const p = res.body.data;
            expect(p).toMatchObject({
                name: 'iPhone X',
                slug: 'iphone-x',
                status: 'draft',
                requiresShipping: true,
                gallery: [],
            });
            expect(p.attributes.map((a: { name: string }) => a.name)).toEqual([
                'Warna',
                'Kapasitas',
            ]);
            expect(p.variants).toHaveLength(3);
            const blk128 = p.variants.find(
                (v: { sku: string }) => v.sku === 'IPX-BLK-128',
            );
            expect(blk128).toMatchObject({
                price: 10_000_000,
                weightGrams: 200,
                lengthCm: 15,
                widthCm: 8,
                heightCm: 2,
                active: true,
            });
            expect(
                blk128.options.map(
                    (o: { attributeName: string; value: string }) =>
                        `${o.attributeName}=${o.value}`,
                ),
            ).toEqual(['Warna=Hitam', 'Kapasitas=128GB']);
            const wht = p.variants.find(
                (v: { sku: string }) => v.sku === 'IPX-WHT-256',
            );
            expect(wht.options.map((o: { value: string }) => o.value)).toEqual([
                'Putih',
                '256GB',
            ]);
            iphone = {
                id: p.id,
                variants: Object.fromEntries(
                    p.variants.map((v: { sku: string; id: string }) => [
                        v.sku,
                        v.id,
                    ]),
                ),
            };
        });

        it('menolak opsi yang tidak valid (kembar, kurang, asing) dan dimensi tidak lengkap', async () => {
            const attempt = (
                variants: unknown[],
                attributeIds = [warna.id, kapasitas.id],
            ) =>
                merch()
                    .post('/api/catalog/products')
                    .send({ name: 'Uji', attributeIds, variants });
            const blk128 = [warna.values['Hitam'], kapasitas.values['128GB']];
            const dupCombo = await attempt([
                variant('U1', { optionValueIds: blk128 }),
                variant('U2', { optionValueIds: [...blk128].reverse() }),
            ]).expect(422);
            expect(dupCombo.body.error).toMatchObject({
                code: 'VARIANT_OPTIONS_INVALID',
                details: { reason: 'duplicate-combination' },
            });
            const missing = await attempt([
                variant('U1', { optionValueIds: [warna.values['Hitam']] }),
            ]).expect(422);
            expect(missing.body.error.details.reason).toBe('missing');
            const foreign = await attempt(
                [
                    variant('U1', {
                        optionValueIds: [
                            warna.values['Hitam'],
                            kapasitas.values['128GB'],
                        ],
                    }),
                ],
                [warna.id],
            ).expect(422);
            expect(foreign.body.error.details.reason).toBe('unknown-value');
            const twoOfOne = await attempt([
                variant('U1', {
                    optionValueIds: [
                        warna.values['Hitam'],
                        warna.values['Putih'],
                        kapasitas.values['128GB'],
                    ],
                }),
            ]).expect(422);
            expect(twoOfOne.body.error.details.reason).toBe(
                'duplicate-attribute',
            );
            const dims = await attempt([
                variant('U1', { optionValueIds: blk128, lengthCm: 10 }),
            ]).expect(422);
            expect(dims.body.error.code).toBe('VARIANT_DIMENSIONS_INCOMPLETE');
        });

        it('menolak SKU kembar (dalam payload maupun yang sudah ada), slug bentrok, dan referensi tak dikenal', async () => {
            const noAttr = (
                variants: unknown[],
                extra: Record<string, unknown> = {},
            ) =>
                merch()
                    .post('/api/catalog/products')
                    .send({ name: 'Uji', variants, ...extra });
            const inPayload = await merch()
                .post('/api/catalog/products')
                .send({
                    name: 'Uji',
                    attributeIds: [warna.id],
                    variants: [
                        variant('DUP', {
                            optionValueIds: [warna.values['Hitam']],
                        }),
                        variant('DUP', {
                            optionValueIds: [warna.values['Putih']],
                        }),
                    ],
                })
                .expect(409);
            expect(inPayload.body.error).toMatchObject({
                code: 'VARIANT_SKU_TAKEN',
                details: { sku: 'DUP' },
            });
            const existing = await noAttr([variant('IPX-BLK-128')]).expect(409);
            expect(existing.body.error.code).toBe('VARIANT_SKU_TAKEN');
            const slug = await noAttr([variant('SLUG-1')], {
                slug: 'iphone-x',
            }).expect(409);
            expect(slug.body.error.code).toBe('PRODUCT_SLUG_TAKEN');
            expect(
                (
                    await noAttr([variant('A1')], {
                        attributeIds: ['nope'],
                    }).expect(404)
                ).body.error.code,
            ).toBe('ATTRIBUTE_NOT_FOUND');
            expect(
                (
                    await noAttr([variant('A2')], {
                        categoryId: 'nope',
                    }).expect(404)
                ).body.error.code,
            ).toBe('CATEGORY_NOT_FOUND');
            expect(
                (await noAttr([variant('A3')], { brandId: 'nope' }).expect(404))
                    .body.error.code,
            ).toBe('BRAND_NOT_FOUND');
            expect(
                (
                    await noAttr([variant('A4')], {
                        mediaIds: ['nope'],
                    }).expect(404)
                ).body.error.code,
            ).toBe('MEDIA_NOT_FOUND');
            expect(
                (await noAttr([variant('A5', { price: -1 })]).expect(400)).body
                    .error.code,
            ).toBe('VALIDATION_FAILED');
            expect((await noAttr([]).expect(400)).body.error.code).toBe(
                'VALIDATION_FAILED',
            );
        });

        it('slug otomatis diberi akhiran bila nama sama; produk tanpa varian-opsi hanya boleh satu varian', async () => {
            const twin = await merch()
                .post('/api/catalog/products')
                .send({ name: 'iPhone X', variants: [variant('TWIN-1')] })
                .expect(201);
            expect(twin.body.data.slug).toBe('iphone-x-2');
            expect(twin.body.data.variants[0].options).toEqual([]);
            await merch()
                .delete(`/api/catalog/products/${twin.body.data.id}`)
                .expect(204);
            await merch()
                .get(`/api/catalog/products/${twin.body.data.id}`)
                .expect(404);

            const k = (
                await merch()
                    .post('/api/catalog/products')
                    .send({
                        name: 'Kabel USB-C',
                        variants: [variant('KBL-1', { price: 50_000 })],
                    })
                    .expect(201)
            ).body.data;
            kabel = { id: k.id, variantId: k.variants[0].id };
            const second = await merch()
                .post(`/api/catalog/products/${kabel.id}/variants`)
                .send(variant('KBL-2'))
                .expect(422);
            expect(second.body.error.details.reason).toBe(
                'duplicate-combination',
            );
        });
    });

    describe('harga dasar dan penerbitan', () => {
        it('mengubah harga dasar butuh price:update; mengubah berat cukup variant:update', async () => {
            const denied = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-256']}`,
                )
                .send({ price: 11_000_000 })
                .expect(403);
            expect(denied.body.error).toMatchObject({
                code: 'PERMISSION_DENIED',
                details: { required: ['price:update'] },
            });
            // harga yang sama = tidak berubah, jadi tidak butuh izin
            await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-256']}`,
                )
                .send({ price: 12_000_000, weightGrams: 210 })
                .expect(200);
            const changed = await pricing()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-WHT-256']}`,
                )
                .send({ price: 12_400_000 })
                .expect(200);
            expect(changed.body.data.price).toBe(12_400_000);
        });

        it('produk belum lengkap tidak bisa diterbitkan; setelah dilengkapi bisa', async () => {
            // IPX-BLK-256 tadi sudah diberi berat 210; kosongkan lagi untuk menguji daftar masalah
            await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-256']}`,
                )
                .send({ weightGrams: 0 })
                .expect(200);
            const res = await merch()
                .patch(`/api/catalog/products/${iphone.id}`)
                .send({ status: 'active' })
                .expect(422);
            expect(res.body.error).toMatchObject({
                code: 'PRODUCT_NOT_PUBLISHABLE',
                details: { problems: ['Berat varian IPX-BLK-256 belum diisi'] },
            });
            await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-256']}`,
                )
                .send({ weightGrams: 210 })
                .expect(200);
            const ok = await merch()
                .patch(`/api/catalog/products/${iphone.id}`)
                .send({
                    status: 'active',
                    categoryId: accPonsel.id,
                    brandId: apple.id,
                })
                .expect(200);
            expect(ok.body.data).toMatchObject({
                status: 'active',
                categoryId: accPonsel.id,
                brandId: apple.id,
            });
        });

        it('produk aktif dijaga: berat 0, varian aktif terakhir, dan varian terakhir tidak bisa dibuang', async () => {
            const zero = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-256']}`,
                )
                .send({ weightGrams: 0 })
                .expect(422);
            expect(zero.body.error.code).toBe('PRODUCT_NOT_PUBLISHABLE');
            const heavy = await merch()
                .post(`/api/catalog/products/${iphone.id}/variants`)
                .send(
                    variant('IPX-WHT-128', {
                        weightGrams: 0,
                        optionValueIds: [
                            warna.values['Putih'],
                            kapasitas.values['128GB'],
                        ],
                    }),
                )
                .expect(422);
            expect(heavy.body.error.code).toBe('PRODUCT_NOT_PUBLISHABLE');

            await merch()
                .patch(`/api/catalog/products/${kabel.id}`)
                .send({ status: 'active' })
                .expect(200);
            const lastActive = await merch()
                .patch(
                    `/api/catalog/products/${kabel.id}/variants/${kabel.variantId}`,
                )
                .send({ active: false })
                .expect(422);
            expect(lastActive.body.error.details.problems).toEqual([
                'Belum ada varian aktif',
            ]);
            const lastOne = await merch()
                .delete(
                    `/api/catalog/products/${kabel.id}/variants/${kabel.variantId}`,
                )
                .expect(409);
            expect(lastOne.body.error.code).toBe('VARIANT_IS_LAST');
        });

        it('barang tak berwujud tidak butuh berat; mengubahnya jadi barang kirim dicek ulang', async () => {
            voucher = (
                await merch()
                    .post('/api/catalog/products')
                    .send({
                        name: 'Voucher Servis',
                        requiresShipping: false,
                        variants: [variant('VCH-1', { weightGrams: 0 })],
                    })
                    .expect(201)
            ).body.data;
            await merch()
                .patch(`/api/catalog/products/${voucher.id}`)
                .send({ status: 'active' })
                .expect(200);
            const res = await merch()
                .patch(`/api/catalog/products/${voucher.id}`)
                .send({ requiresShipping: true })
                .expect(422);
            expect(res.body.error.details.problems).toEqual([
                'Berat varian VCH-1 belum diisi',
            ]);
        });

        it('PATCH tanpa optionValueIds tidak menghapus opsi; opsi kembar saat ubah ditolak', async () => {
            const added = await merch()
                .post(`/api/catalog/products/${iphone.id}/variants`)
                .send(
                    variant('IPX-WHT-128', {
                        price: 10_500_000,
                        optionValueIds: [
                            warna.values['Putih'],
                            kapasitas.values['128GB'],
                        ],
                    }),
                )
                .expect(201);
            iphone.variants['IPX-WHT-128'] = added.body.data.id;
            const keep = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${added.body.data.id}`,
                )
                .send({ barcode: '899000111' })
                .expect(200);
            expect(keep.body.data.options).toHaveLength(2);
            expect(keep.body.data.barcode).toBe('899000111');
            const clash = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${added.body.data.id}`,
                )
                .send({
                    optionValueIds: [
                        warna.values['Hitam'],
                        kapasitas.values['128GB'],
                    ],
                })
                .expect(422);
            expect(clash.body.error.details.reason).toBe(
                'duplicate-combination',
            );
            const sku = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${added.body.data.id}`,
                )
                .send({ sku: 'IPX-BLK-128' })
                .expect(409);
            expect(sku.body.error.code).toBe('VARIANT_SKU_TAKEN');
            const barcode = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-128']}`,
                )
                .send({ barcode: '899000111' })
                .expect(409);
            expect(barcode.body.error.code).toBe('VARIANT_BARCODE_TAKEN');
        });
    });

    describe('daftar & pencarian produk', () => {
        it('mencari lewat nama dan SKU; filter kategori mencakup sub-kategori; ringkasan harga', async () => {
            draftProduct = (
                await merch()
                    .post('/api/catalog/products')
                    .send({
                        name: 'Casing Draft',
                        variants: [variant('CSG-1')],
                    })
                    .expect(201)
            ).body.data;
            const ids = async (query: string) =>
                (
                    (
                        await merch()
                            .get(`/api/catalog/products?${query}`)
                            .expect(200)
                    ).body.data as Array<{ id: string }>
                ).map((p) => p.id);

            expect(await ids('q=iphone')).toEqual([iphone.id]);
            expect(await ids('q=IPX-WHT')).toEqual([iphone.id]);
            expect(await ids('q=899000111')).toEqual([iphone.id]);
            expect(await ids(`categoryId=${root.id}`)).toEqual([iphone.id]); // iPhone ada di cucu Elektronik
            expect(await ids(`categoryId=${other.id}`)).toEqual([]);
            expect(await ids(`brandId=${apple.id}`)).toEqual([iphone.id]);
            expect(await ids('status=draft')).toEqual([draftProduct.id]);
            expect(await ids('q=%25')).toEqual([]); // % dinetralkan, bukan wildcard

            const res = await merch()
                .get(`/api/catalog/products?q=iphone`)
                .expect(200);
            expect(res.body.data[0]).toMatchObject({
                variantCount: 4,
                minPrice: 10_000_000,
                maxPrice: 12_400_000,
                status: 'active',
            });
            const page = await merch()
                .get('/api/catalog/products?perPage=2&page=2')
                .expect(200);
            expect(page.body.metadata).toMatchObject({
                page: 2,
                perPage: 2,
                total: 4,
                totalPages: 2,
            });
            expect(page.body.data).toHaveLength(2);
        });
    });

    describe('katalog per outlet: harga khusus', () => {
        const row = async (
            outletId: string,
            agent: TestAgent,
            productId: string,
            sku: string,
        ) => {
            const res = await at(agent, outletId)
                .get('/api/catalog/outlet/products?perPage=100')
                .expect(200);
            const product = (
                res.body.data as Array<{
                    id: string;
                    variants: Array<{ sku: string }>;
                }>
            ).find((p) => p.id === productId);
            return {
                product,
                variant: product?.variants.find((v) => v.sku === sku),
            };
        };

        it('daftar outlet hanya memuat produk aktif dan harga akhir = harga dasar bila tak ada override', async () => {
            const res = await owner()
                .get('/api/catalog/outlet/products?perPage=100')
                .expect(200);
            const ids = (res.body.data as Created[]).map((p) => p.id);
            expect(ids).toContain(iphone.id);
            expect(ids).not.toContain(draftProduct.id); // draft tidak relevan untuk outlet
            const { variant: v, product } = await row(
                outletA,
                agents['owner'] as TestAgent,
                iphone.id,
                'IPX-BLK-128',
            );
            expect(v).toMatchObject({
                label: 'Hitam / 128GB',
                basePrice: 10_000_000,
                priceOverride: null,
                price: 10_000_000,
                hidden: false,
            });
            expect(product).toMatchObject({ hidden: false });
        });

        it('override harga hanya berlaku di outlet yang mengaturnya', async () => {
            await mgr()
                .patch(
                    `/api/catalog/outlet/variants/${iphone.variants['IPX-BLK-128']}`,
                )
                .send({ priceOverride: 9_500_000 })
                .expect(204);
            const a = await row(
                outletA,
                agents['owner'] as TestAgent,
                iphone.id,
                'IPX-BLK-128',
            );
            expect(a.variant).toMatchObject({
                basePrice: 10_000_000,
                priceOverride: 9_500_000,
                price: 9_500_000,
            });
            const b = await row(
                outletB,
                agents['owner'] as TestAgent,
                iphone.id,
                'IPX-BLK-128',
            );
            expect(b.variant).toMatchObject({
                priceOverride: null,
                price: 10_000_000,
            });

            const only = await owner()
                .get('/api/catalog/outlet/products?overridden=true')
                .expect(200);
            expect((only.body.data as Created[]).map((p) => p.id)).toEqual([
                iphone.id,
            ]);
            const none = await at(agents['owner'] as TestAgent, outletB)
                .get('/api/catalog/outlet/products?overridden=true')
                .expect(200);
            expect(none.body.data).toEqual([]);
        });

        it('izin dicek per field: price:override untuk harga, visibility:update untuk sembunyikan', async () => {
            const id = iphone.variants['IPX-BLK-128'];
            await priceOnly()
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ priceOverride: 9_400_000 })
                .expect(204);
            const denied = await priceOnly()
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ hidden: true })
                .expect(403);
            expect(denied.body.error).toMatchObject({
                code: 'PERMISSION_DENIED',
                details: { required: ['visibility:update'] },
            });
            const none = await at(agents['merch'] as TestAgent, outletA)
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ priceOverride: 1 })
                .expect(403);
            expect(none.body.error.details.required).toEqual([
                'price:override',
            ]);
            await at(agents['customer'] as TestAgent, outletA)
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ priceOverride: 1 })
                .expect(403);
            await mgr()
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({})
                .expect(400);
            const unknown = await mgr()
                .patch('/api/catalog/outlet/variants/tidak-ada')
                .send({ hidden: true })
                .expect(404);
            expect(unknown.body.error.code).toBe('VARIANT_NOT_FOUND');
        });

        it('pengecualian yang kembali ke bawaan dihapus dari tabel (tabel hanya berisi pengecualian)', async () => {
            const id = iphone.variants['IPX-BLK-128'];
            const count = async () =>
                (
                    await pool.query(
                        'select count(*)::int as n from variant_outlet where variant_id = $1',
                        [id],
                    )
                ).rows[0].n as number;
            expect(await count()).toBe(1);
            await mgr()
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ hidden: true })
                .expect(204); // override + hidden
            await mgr()
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ priceOverride: null })
                .expect(204);
            expect(await count()).toBe(1); // masih hidden
            await mgr()
                .patch(`/api/catalog/outlet/variants/${id}`)
                .send({ hidden: false })
                .expect(204);
            expect(await count()).toBe(0);
            expect(
                (
                    await row(
                        outletA,
                        agents['owner'] as TestAgent,
                        iphone.id,
                        'IPX-BLK-128',
                    )
                ).variant,
            ).toMatchObject({ priceOverride: null, hidden: false });
        });
    });

    describe('katalog per outlet: visibilitas', () => {
        const visibleIds = async (outletId: string, visibility: string) =>
            (
                (
                    await at(agents['owner'] as TestAgent, outletId)
                        .get(
                            `/api/catalog/outlet/products?visibility=${visibility}&perPage=100`,
                        )
                        .expect(200)
                ).body.data as Created[]
            ).map((p) => p.id);
        const hide = (hidden: boolean, scope: unknown, agent = mgr()) =>
            agent
                .post('/api/catalog/outlet/visibility')
                .send({ hidden, scope });

        it('sembunyikan produk terpilih: hanya di outlet itu, idempoten, bisa ditinjau dan dikembalikan', async () => {
            const first = await hide(true, {
                type: 'products',
                productIds: [iphone.id],
            }).expect(200);
            expect(first.body.data).toEqual({ affected: 1 });
            expect(
                (
                    await hide(true, {
                        type: 'products',
                        productIds: [iphone.id],
                    }).expect(200)
                ).body.data,
            ).toEqual({ affected: 0 });
            expect(await visibleIds(outletA, 'hidden')).toEqual([iphone.id]);
            expect(await visibleIds(outletA, 'visible')).not.toContain(
                iphone.id,
            );
            expect(await visibleIds(outletB, 'hidden')).toEqual([]);

            expect(
                (
                    await hide(false, {
                        type: 'products',
                        productIds: [iphone.id, 'tidak-ada'],
                    }).expect(200)
                ).body.data,
            ).toEqual({ affected: 1 });
            expect(await visibleIds(outletA, 'hidden')).toEqual([]);
        });

        it('aksi massal lewat filter kategori (termasuk sub-kategori), brand, dan seluruh katalog', async () => {
            expect(
                (
                    await hide(true, {
                        type: 'filter',
                        categoryId: root.id,
                    }).expect(200)
                ).body.data,
            ).toEqual({ affected: 1 });
            expect(await visibleIds(outletA, 'hidden')).toEqual([iphone.id]);
            expect(
                (
                    await hide(false, {
                        type: 'filter',
                        brandId: apple.id,
                    }).expect(200)
                ).body.data,
            ).toEqual({ affected: 1 });

            // "sembunyikan semua, lalu tampilkan beberapa": cara menyiapkan outlet berisi sedikit produk
            const all = await hide(true, { type: 'all' }).expect(200);
            expect(all.body.data.affected).toBe(4); // iPhone, Kabel, Voucher, Casing (semua status)
            expect(await visibleIds(outletA, 'visible')).toEqual([]);
            await hide(false, {
                type: 'products',
                productIds: [kabel.id, voucher.id],
            }).expect(200);
            expect((await visibleIds(outletA, 'visible')).sort()).toEqual(
                [kabel.id, voucher.id].sort(),
            );
            expect(await visibleIds(outletB, 'visible')).toHaveLength(3); // outlet lain tidak tersentuh
            await hide(false, { type: 'all' }).expect(200);
            expect(await visibleIds(outletA, 'hidden')).toEqual([]);
        });

        it('filter kosong ditolak; tanpa visibility:update ditolak', async () => {
            expect(
                (await hide(true, { type: 'filter' }).expect(400)).body.error
                    .code,
            ).toBe('VALIDATION_FAILED');
            const denied = await hide(
                true,
                { type: 'all' },
                priceOnly(),
            ).expect(403);
            expect(denied.body.error.code).toBe('PERMISSION_DENIED');
        });
    });

    describe('CatalogReader (untuk penjualan / keranjang / storefront)', () => {
        it('hanya varian yang bisa dijual di outlet itu, dengan harga akhir dan data kurir', async () => {
            const reader = app.get(CatalogReader);
            const blk128 = iphone.variants['IPX-BLK-128'] as string;
            const all = Object.values(iphone.variants);
            const first = await reader.findSellable(outletA, [
                ...all,
                'tidak-ada',
            ]);
            expect([...first.keys()].sort()).toEqual([...all].sort());
            expect(first.get(blk128)).toEqual({
                variantId: blk128,
                productId: iphone.id,
                productName: 'iPhone X',
                sku: 'IPX-BLK-128',
                label: 'Hitam / 128GB',
                basePrice: 10_000_000,
                price: 10_000_000,
                weightGrams: 200,
                lengthCm: 15,
                widthCm: 8,
                heightCm: 2,
                requiresShipping: true,
            });

            // harga khusus outlet A saja
            await mgr()
                .patch(`/api/catalog/outlet/variants/${blk128}`)
                .send({ priceOverride: 9_000_000 })
                .expect(204);
            expect(
                (await reader.findSellable(outletA, [blk128])).get(blk128)
                    ?.price,
            ).toBe(9_000_000);
            expect(
                (await reader.findSellable(outletB, [blk128])).get(blk128)
                    ?.price,
            ).toBe(10_000_000);

            // varian disembunyikan, varian nonaktif, produk disembunyikan, produk draft: semuanya tidak dijual
            const wht128 = iphone.variants['IPX-WHT-128'] as string;
            await mgr()
                .patch(`/api/catalog/outlet/variants/${blk128}`)
                .send({ hidden: true })
                .expect(204);
            await merch()
                .patch(`/api/catalog/products/${iphone.id}/variants/${wht128}`)
                .send({ active: false })
                .expect(200);
            const partial = await reader.findSellable(outletA, all);
            expect([...partial.keys()]).not.toContain(blk128);
            expect([...partial.keys()]).not.toContain(wht128);
            expect(partial.size).toBe(2);
            expect(
                (await reader.findSellable(outletB, [blk128])).has(blk128),
            ).toBe(true);

            await mgr()
                .post('/api/catalog/outlet/visibility')
                .send({
                    hidden: true,
                    scope: { type: 'products', productIds: [iphone.id] },
                })
                .expect(200);
            expect((await reader.findSellable(outletA, all)).size).toBe(0);
            expect(
                (
                    await reader.findSellable(outletB, [
                        iphone.variants['IPX-BLK-256'] as string,
                    ])
                ).size,
            ).toBe(1);
            await mgr()
                .post('/api/catalog/outlet/visibility')
                .send({ hidden: false, scope: { type: 'all' } })
                .expect(200);

            const draftVariant = (
                await merch()
                    .get(`/api/catalog/products/${draftProduct.id}`)
                    .expect(200)
            ).body.data.variants[0].id as string;
            expect(
                (await reader.findSellable(outletA, [draftVariant])).size,
            ).toBe(0);
            expect((await reader.findSellable(outletA, [])).size).toBe(0);
        });
    });

    describe('gambar (modul media) dan integritas data', () => {
        const upload = async (): Promise<string> => {
            const ticket = (
                await owner()
                    .post('/api/media/uploads')
                    .send({ contentType: 'image/webp', sizeBytes: 102 })
                    .expect(201)
            ).body.data;
            storage.put(`media/${ticket.id}.webp`, validWebp(), 'image/webp');
            await owner().post(`/api/media/${ticket.id}/confirm`).expect(200);
            return ticket.id as string;
        };

        it('galeri produk berurutan (sampul = pertama), logo brand, gambar kategori, dan varian', async () => {
            const [m1, m2] = [await upload(), await upload()];
            const withGallery = await merch()
                .patch(`/api/catalog/products/${iphone.id}`)
                .send({ mediaIds: [m1, m2] })
                .expect(200);
            expect(
                withGallery.body.data.gallery.map((g: { id: string }) => g.id),
            ).toEqual([m1, m2]);
            expect(withGallery.body.data.gallery[0].url).toBe(
                `https://cdn.toko.test/media/${m1}.webp`,
            );
            const list = await merch()
                .get('/api/catalog/products?q=iphone')
                .expect(200);
            expect(list.body.data[0].cover.id).toBe(m1);
            const reordered = await merch()
                .patch(`/api/catalog/products/${iphone.id}`)
                .send({ mediaIds: [m2] })
                .expect(200);
            expect(
                reordered.body.data.gallery.map((g: { id: string }) => g.id),
            ).toEqual([m2]);

            const cat = await merch()
                .patch(`/api/catalog/categories/${root.id}`)
                .send({ imageId: m1 })
                .expect(200);
            expect(cat.body.data.image.id).toBe(m1);
            const brandRes = await merch()
                .patch(`/api/catalog/brands/${apple.id}`)
                .send({ logoId: m1 })
                .expect(200);
            expect(brandRes.body.data.logo.width).toBe(123);
            const variantImage = await merch()
                .patch(
                    `/api/catalog/products/${iphone.id}/variants/${iphone.variants['IPX-BLK-256']}`,
                )
                .send({ imageId: m2 })
                .expect(200);
            expect(variantImage.body.data.image.id).toBe(m2);

            // media yang dipakai tidak bisa dihapus dari pustaka
            const inUse = await owner().delete(`/api/media/${m1}`).expect(409);
            expect(inUse.body.error.code).toBe('MEDIA_IN_USE');
        });

        it('data yang dipakai modul lain (FK restrict) tidak bisa dihapus; produk diarsipkan', async () => {
            await pool.query(
                'create table if not exists test_sale_item (variant_id text references variant(id) on delete restrict)',
            );
            const blk128 = iphone.variants['IPX-BLK-128'] as string;
            await pool.query('insert into test_sale_item values ($1)', [
                blk128,
            ]);

            expect(
                (
                    await merch()
                        .delete(
                            `/api/catalog/products/${iphone.id}/variants/${blk128}`,
                        )
                        .expect(409)
                ).body.error.code,
            ).toBe('VARIANT_IN_USE');
            expect(
                (
                    await merch()
                        .delete(`/api/catalog/products/${iphone.id}`)
                        .expect(409)
                ).body.error.code,
            ).toBe('PRODUCT_IN_USE');

            // jalur normal: arsipkan, otomatis lenyap dari outlet dan tidak bisa dijual
            await merch()
                .patch(`/api/catalog/products/${iphone.id}`)
                .send({ status: 'archived' })
                .expect(200);
            expect(
                (
                    (
                        await owner()
                            .get('/api/catalog/outlet/products?perPage=100')
                            .expect(200)
                    ).body.data as Created[]
                ).map((p) => p.id),
            ).not.toContain(iphone.id);
            expect(
                (await app.get(CatalogReader).findSellable(outletA, [blk128]))
                    .size,
            ).toBe(0);
            await pool.query('drop table test_sale_item');
        });

        it('atribut, nilai, brand, dan kategori yang masih dipakai tidak bisa dihapus', async () => {
            expect(
                (
                    await merch()
                        .delete(
                            `/api/catalog/attributes/${warna.id}/values/${warna.values['Hitam']}`,
                        )
                        .expect(409)
                ).body.error.code,
            ).toBe('ATTRIBUTE_IN_USE');
            expect(
                (
                    await merch()
                        .delete(`/api/catalog/attributes/${warna.id}`)
                        .expect(409)
                ).body.error.code,
            ).toBe('ATTRIBUTE_IN_USE');
            expect(
                (
                    await merch()
                        .delete(`/api/catalog/brands/${apple.id}`)
                        .expect(409)
                ).body.error.code,
            ).toBe('BRAND_IN_USE');
            expect(
                (
                    await merch()
                        .delete(`/api/catalog/categories/${accPonsel.id}`)
                        .expect(409)
                ).body.error.code,
            ).toBe('CATEGORY_IN_USE');
            // nilai yang belum dipakai boleh dihapus
            const extra = (
                await merch()
                    .post(`/api/catalog/attributes/${warna.id}/values`)
                    .send({ value: 'Merah' })
                    .expect(201)
            ).body.data;
            const merah = (
                extra.values as Array<{ id: string; value: string }>
            ).find((v) => v.value === 'Merah');
            await merch()
                .delete(
                    `/api/catalog/attributes/${warna.id}/values/${merah?.id}`,
                )
                .expect(204);
        });

        it('varian yang tidak dipakai bisa dihapus; produk tak ada: 404', async () => {
            const wht128 = iphone.variants['IPX-WHT-128'] as string;
            await merch()
                .delete(`/api/catalog/products/${iphone.id}/variants/${wht128}`)
                .expect(204);
            await merch()
                .delete(`/api/catalog/products/${iphone.id}/variants/${wht128}`)
                .expect(404);
            await merch().get('/api/catalog/products/tidak-ada').expect(404);
            const anonymous = await anon
                .get('/api/catalog/products')
                .expect(401);
            expect(anonymous.body.error.code).toBeDefined();
        });
    });
});
