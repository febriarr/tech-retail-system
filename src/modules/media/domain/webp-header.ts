/** Jumlah byte awal yang cukup untuk membaca header semua varian WebP. */
export const WEBP_HEADER_BYTES = 30;

export interface WebpDimensions {
    width: number;
    height: number;
}

const ascii = (bytes: Uint8Array, from: number, to: number): string =>
    String.fromCharCode(...bytes.subarray(from, to));

const at = (bytes: Uint8Array, index: number): number => bytes[index] ?? 0;

/**
 * Memvalidasi header WebP sungguhan (bukan sekadar Content-Type dari client) dan membaca ukuran pikselnya.
 * Mendukung tiga varian: lossy `VP8 `, lossless `VP8L`, dan extended `VP8X` (alpha/animasi).
 *
 * `fileSize` = ukuran objek sebenarnya; ukuran RIFF di header harus cocok sehingga berkas terpotong ditolak.
 * Mengembalikan `null` bila bukan WebP yang sah.
 */
export function parseWebpHeader(
    bytes: Uint8Array,
    fileSize: number,
): WebpDimensions | null {
    if (bytes.length < WEBP_HEADER_BYTES) return null;
    if (ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 12) !== 'WEBP') {
        return null;
    }
    const riffSize =
        at(bytes, 4) +
        (at(bytes, 5) << 8) +
        (at(bytes, 6) << 16) +
        at(bytes, 7) * 2 ** 24;
    // RIFF = ukuran berkas dikurangi 8 byte header; toleransi 1 byte untuk padding.
    if (Math.abs(riffSize + 8 - fileSize) > 1) return null;

    const dimensions = readDimensions(bytes, ascii(bytes, 12, 16));
    if (!dimensions || dimensions.width < 1 || dimensions.height < 1) {
        return null;
    }
    return dimensions;
}

function readDimensions(
    bytes: Uint8Array,
    chunk: string,
): WebpDimensions | null {
    switch (chunk) {
        case 'VP8 ': {
            // kode awal frame 9d 01 2a, lalu lebar & tinggi 14-bit little-endian
            if (
                at(bytes, 23) !== 0x9d ||
                at(bytes, 24) !== 0x01 ||
                at(bytes, 25) !== 0x2a
            ) {
                return null;
            }
            return {
                width: (at(bytes, 26) | (at(bytes, 27) << 8)) & 0x3fff,
                height: (at(bytes, 28) | (at(bytes, 29) << 8)) & 0x3fff,
            };
        }
        case 'VP8L': {
            if (at(bytes, 20) !== 0x2f) return null;
            const b0 = at(bytes, 21);
            const b1 = at(bytes, 22);
            const b2 = at(bytes, 23);
            const b3 = at(bytes, 24);
            return {
                width: 1 + (((b1 & 0x3f) << 8) | b0),
                height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | (b1 >> 6)),
            };
        }
        case 'VP8X': {
            // ukuran kanvas disimpan sebagai (nilai - 1), 24-bit little-endian
            return {
                width:
                    1 +
                    (at(bytes, 24) |
                        (at(bytes, 25) << 8) |
                        (at(bytes, 26) << 16)),
                height:
                    1 +
                    (at(bytes, 27) |
                        (at(bytes, 28) << 8) |
                        (at(bytes, 29) << 16)),
            };
        }
        default:
            return null;
    }
}
