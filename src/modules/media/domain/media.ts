import { randomUUID } from 'node:crypto';
import { MEDIA_CONTENT_TYPE } from '../../../../shared/index.js';
import type { DomainError } from '../../../common/domain/domain-error.js';
import { mediaKey } from './media-key.js';
import {
    MediaInvalidError,
    MediaTooLargeError,
} from './media.errors.js';

export type MediaStatus = 'pending' | 'ready';

export interface MediaProps {
    id: string;
    key: string;
    status: MediaStatus;
    contentType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    /** id pengguna pengunggah (tanpa relasi: tabel user milik modul identity). */
    uploadedBy: string;
    createdAt: Date;
    confirmedAt: Date | null;
}

/** Metadata objek di storage (hasil HEAD), dipakai untuk memeriksa berkas yang diunggah client. */
export interface StoredObjectMeta {
    sizeBytes: number;
    contentType: string | undefined;
}

/**
 * Satu berkas gambar di R2. Siklus hidup: `pending` (tiket dibuat) -> `ready` (berkas terverifikasi WebP sah).
 * Media company-wide dan tidak pernah ditimpa: ganti gambar = media baru.
 */
export class Media {
    private constructor(private readonly props: MediaProps) {}

    /** Tiket upload baru. Menolak ukuran yang sudah pasti melebihi batas. */
    static requestUpload(input: {
        uploadedBy: string;
        sizeBytes: number;
        maxBytes: number;
        now?: Date;
    }): Media {
        if (input.sizeBytes > input.maxBytes) {
            throw new MediaTooLargeError(input.maxBytes);
        }
        const id = randomUUID();
        return new Media({
            id,
            key: mediaKey(id),
            status: 'pending',
            contentType: MEDIA_CONTENT_TYPE,
            sizeBytes: input.sizeBytes,
            width: null,
            height: null,
            uploadedBy: input.uploadedBy,
            createdAt: input.now ?? new Date(),
            confirmedAt: null,
        });
    }

    /** Merekonstruksi dari data tersimpan (dipakai repository). */
    static restore(props: MediaProps): Media {
        return new Media({ ...props });
    }

    get id(): string {
        return this.props.id;
    }
    get key(): string {
        return this.props.key;
    }
    get status(): MediaStatus {
        return this.props.status;
    }
    get contentType(): string {
        return this.props.contentType;
    }
    get sizeBytes(): number {
        return this.props.sizeBytes;
    }
    get width(): number | null {
        return this.props.width;
    }
    get height(): number | null {
        return this.props.height;
    }
    get uploadedBy(): string {
        return this.props.uploadedBy;
    }
    get createdAt(): Date {
        return this.props.createdAt;
    }
    get confirmedAt(): Date | null {
        return this.props.confirmedAt;
    }
    get isReady(): boolean {
        return this.props.status === 'ready';
    }

    isUploadedBy(userId: string): boolean {
        return this.props.uploadedBy === userId;
    }

    /**
     * Memeriksa metadata objek hasil unggahan. Mengembalikan error bila berkas tidak sah (pemanggil harus
     * membuang objek dan barisnya), `null` bila lolos ke pemeriksaan header.
     */
    checkStoredObject(
        object: StoredObjectMeta,
        maxBytes: number,
    ): DomainError | null {
        if (object.sizeBytes > maxBytes) return new MediaTooLargeError(maxBytes);
        if (object.contentType !== MEDIA_CONTENT_TYPE) {
            return new MediaInvalidError('content-type');
        }
        return null;
    }

    /** `pending` -> `ready` setelah header WebP terverifikasi. */
    markReady(
        file: { sizeBytes: number; width: number; height: number },
        now: Date = new Date(),
    ): void {
        if (this.props.status === 'ready') return;
        this.props.status = 'ready';
        this.props.sizeBytes = file.sizeBytes;
        this.props.width = file.width;
        this.props.height = file.height;
        this.props.confirmedAt = now;
    }
}
