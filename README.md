# tech-retail-system

Backend NestJS (modular monolith + Clean Architecture) dengan Drizzle ORM, Zod, dan Better Auth.

```bash
pnpm install
pnpm start:dev          # development
pnpm test               # unit + test arsitektur
pnpm test:e2e           # e2e (butuh Postgres, lihat test/global-setup.ts)
pnpm db:generate        # migrasi drizzle-kit setelah mengubah *.schema.ts
pnpm typecheck && pnpm lint
```

## Arsitektur

Setiap modul di `src/modules/<nama>/` memakai struktur layer-first, sub-fitur di dalam layer:

```
<modul>/
├─ domain/<fitur>/          entity (class), aturan, error (DomainError), port repository (abstract class)
├─ application/<fitur>/     use case, port query (sisi baca), view model
├─ infrastructure/<fitur>/  Drizzle*Repository, Drizzle*Query, *.schema.ts, *.persistence-mapper.ts
├─ presentation/<fitur>/    controller, presenter (view -> DTO `shared/`), guard
├─ <nama>.module.ts         perakitan DI
└─ index.ts                 API publik; modul lain hanya boleh mengimpor dari sini
```

Arah dependensi: `presentation` & `infrastructure` -> `application` -> `domain`. Domain tidak mengimpor NestJS/Drizzle;
application tidak mengimpor infrastructure/presentation. Aturan ini (dan batas antar-modul) dijaga oleh
`src/architecture.spec.ts`.

Konvensi:

- **Port = abstract class**, adapter `extends` port (`DrizzleBrandRepository extends BrandRepository`). Abstract class
  sekaligus menjadi token DI, jadi tidak perlu `@Inject('TOKEN')`.
- **Satu use case = satu kelas** (`create-brand.use-case.ts`, method `execute()`). Tidak ada `*Service`.
- **Tulis lewat agregat** (`repository.find` -> mutasi di entity -> `repository.save`); **baca lewat query port** yang
  mengembalikan record/view tanpa memuat agregat.
- **Presenter** memetakan view ke DTO di `shared/` (kontrak Zod yang dipakai frontend). Kontrak HTTP tidak berubah.
- **Error**: aturan bisnis melempar `DomainError(code, message, kind)`; hanya `AppExceptionFilter` yang menerjemahkan
  `kind` ke status HTTP.
- **Constraint database diberi nama** dan dikenali lewat `error.constraint` (bukan parsing teks `detail`).
- Permission dideklarasikan per modul (`definePermissions` + provider `MODULE_PERMISSIONS`) dan ditemukan identity
  lewat `DiscoveryService`.

## TransactionManager (modul `transaction`)

Transaksi lintas modul tanpa melempar `tx`: `TransactionManager` menyimpan transaksi aktif di `AsyncLocalStorage`, dan
semua repository membaca handle lewat `DbContext`.

```ts
@Injectable()
export class PlaceOrderUseCase {
    constructor(
        private readonly transactions: TransactionManager,
        private readonly orders: OrderRepository,     // modul sales
        private readonly stock: StockReserver,        // API publik modul inventory
    ) {}

    execute(input: PlaceOrderInput) {
        return this.transactions.run(async () => {
            const order = Order.place(input);
            await this.orders.add(order);
            await this.stock.reserve(order.lines);    // otomatis dalam transaksi yang sama
            return order.id;
        });
    }
}
```

- `run(work, { propagation })`: `required` (bawaan, bergabung), `nested` (savepoint; kegagalan blok bisa ditangkap
  pemanggil), `requiresNew` (koneksi terpisah, mis. audit yang harus tetap tersimpan).
- `afterCommit(hook)`: kirim email/event/hapus objek storage hanya setelah commit; dibuang bila rollback.
- Semua pekerjaan di dalam `run` harus di-`await`.
- Repository memakai `this.context.db` (`DbContext`), tidak pernah menerima `tx`.
- Pengecualian: Better Auth memakai koneksi sendiri, jadi pembuatan akun tidak ikut transaksi.

Lihat juga README tiap modul (`identity`, `catalog`, `media`).
