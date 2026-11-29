import {
    ObjectStorage,
    type ObjectHead,
    type PresignedPut,
} from '../../src/modules/media/application/object-storage.js';

/** Penyimpanan objek di memori: menggantikan R2 di test. `put` meniru client yang melakukan PUT ke presigned URL. */
export class FakeObjectStorage extends ObjectStorage {
    private readonly objects = new Map<
        string,
        { bytes: Uint8Array; contentType: string }
    >();

    put(key: string, bytes: Uint8Array, contentType: string): void {
        this.objects.set(key, { bytes, contentType });
    }

    has(key: string): boolean {
        return this.objects.has(key);
    }

    presignPut(input: {
        key: string;
        contentType: string;
        cacheControl: string;
    }): Promise<PresignedPut> {
        return Promise.resolve({
            url: `https://r2.test/${input.key}?signature=fake`,
            headers: {
                'cache-control': input.cacheControl,
                'content-type': input.contentType,
            },
        });
    }

    head(key: string): Promise<ObjectHead | null> {
        const found = this.objects.get(key);
        return Promise.resolve(
            found
                ? {
                      sizeBytes: found.bytes.length,
                      contentType: found.contentType,
                  }
                : null,
        );
    }

    readStart(key: string, length: number): Promise<Uint8Array> {
        return Promise.resolve(
            this.objects.get(key)?.bytes.subarray(0, length) ??
                new Uint8Array(),
        );
    }

    delete(key: string): Promise<void> {
        this.objects.delete(key);
        return Promise.resolve();
    }
}
