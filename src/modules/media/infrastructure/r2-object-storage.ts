import { Env } from '../../../config/env.js';
import { ObjectHead, ObjectStorage, PresignedPut } from '../application/object-storage.js';
import {
    DeleteObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    NotFound,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

type R2Config = Pick<
    Env,
    'R2_ACCOUNT_ID' | 'R2_ACCESS_KEY' | 'R2_SECRET_ACCESS_KEY' | 'R2_BUCKET'
>;

export class R2ObjectStorage extends ObjectStorage {
    private readonly client: S3Client;
    private readonly bucket: string;

    constructor(config: R2Config) {
        super();
        this.bucket = config.R2_BUCKET;
        this.client = new S3Client({
            region: 'auto',
            requestChecksumCalculation: 'WHEN_REQUIRED',
            endpoint: `https://${config.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
            credentials: {
                accessKeyId: config.R2_ACCESS_KEY,
                secretAccessKey: config.R2_SECRET_ACCESS_KEY,
            },
        });
    }

    async presignPut(input: {
        key: string;
        contentType: string;
        cacheControl: string;
        expiresInSeconds: number;
    }): Promise<PresignedPut> {
        const url = await getSignedUrl(
            this.client,
            new PutObjectCommand({
                Bucket: this.bucket,
                Key: input.key,
                ContentType: input.contentType,
                CacheControl: input.cacheControl,
            }),
            {
                expiresIn: input.expiresInSeconds,
                // Secara bawaan kedua header ini TIDAK ikut ditandatangani; paksa agar client tidak bisa menggantinya
                signableHeaders: new Set(['content-type', 'cache-control']),
            },
        );
        return { url, headers: signedHeaders(url, input) };
    }

    async head(key: string): Promise<ObjectHead | null> {
        try {
            const res = await this.client.send(
                new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
            );
            return {
                sizeBytes: res.ContentLength ?? 0,
                contentType: res.ContentType,
            };
        } catch (err) {
            if (err instanceof NotFound) return null;
            throw err;
        }
    }

    async readStart(key: string, length: number): Promise<Uint8Array> {
        const res = await this.client.send(
            new GetObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Range: `bytes=0-${length - 1}`,
            }),
        );
        return (await res.Body?.transformToByteArray()) ?? new Uint8Array();
    }

    async delete(key: string): Promise<void> {
        await this.client.send(
            new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
        );
    }
}

/**
 * Header yang ikut ditandatangani (kecuali `host`) harus dikirim client; nilainya kita ketahui dari input
 */
function signedHeaders(
    url: string,
    input: { contentType: string; cacheControl: string },
): Record<string, string> {
    const signed = (new URL(url).searchParams.get('X-Amz-SignedHeaders') ?? '')
        .split(';')
        .filter((name) => name !== '' && name !== 'host');
    const known: Record<string, string> = {
        'content-type': input.contentType,
        'cache-control': input.cacheControl,
    };
    return Object.fromEntries(
        signed.map((name) => {
            const value = known[name];
            if (value === undefined) {
                throw new Error(`Header bertanda tangan tak dikenal: ${name}`);
            }
            return [name, value];
        }),
    );
}
