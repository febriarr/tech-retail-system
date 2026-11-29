/** 30 byte pertama WebP lossy 123x77 buatan libwebp sungguhan; ukuran berkas utuh 102 byte. */
const LOSSY_HEADER_HEX =
    '524946465e0000005745425056503820520000001005009d012a7b004d00';

/** WebP sah berukuran 123x77 (header asli, sisanya isi kosong). */
export function validWebp(): Uint8Array {
    const bytes = new Uint8Array(102);
    bytes.set(
        Uint8Array.from(LOSSY_HEADER_HEX.match(/../g) ?? [], (b) =>
            parseInt(b, 16),
        ),
    );
    return bytes;
}

/** Bukan WebP (PNG), tetapi dikirim dengan Content-Type image/webp. */
export function pngDisguisedAsWebp(): Uint8Array {
    const bytes = new Uint8Array(102);
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return bytes;
}
