import { DomainError } from '../../../common/domain/domain-error.js';

export class MediaNotFoundError extends DomainError {
    constructor() {
        super('MEDIA_NOT_FOUND', 'Media tidak ditemukan', 'not_found');
    }
}

export class MediaTooLargeError extends DomainError {
    constructor(maxBytes: number) {
        super('MEDIA_TOO_LARGE', 'Ukuran gambar melebihi batas', 'too_large', {
            maxBytes,
        });
    }
}

/** Konfirmasi dipanggil sebelum berkasnya sampai di R2. Aman diulang setelah upload selesai. */
export class MediaNotUploadedError extends DomainError {
    constructor() {
        super(
            'MEDIA_NOT_UPLOADED',
            'Berkas belum terunggah ke penyimpanan',
            'conflict',
        );
    }
}

/** Berkas yang terunggah bukan WebP yang sah. Objeknya sudah dihapus; minta tiket upload baru. */
export class MediaInvalidError extends DomainError {
    constructor(reason: string) {
        super(
            'MEDIA_INVALID',
            'Berkas bukan gambar WebP yang valid',
            'unprocessable',
            { reason },
        );
    }
}

export class MediaInUseError extends DomainError {
    constructor() {
        super(
            'MEDIA_IN_USE',
            'Media masih dipakai. Lepaskan dari data yang memakainya lebih dulu.',
            'conflict',
        );
    }
}
