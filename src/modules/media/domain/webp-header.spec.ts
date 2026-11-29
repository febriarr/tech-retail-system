import { describe, expect, it } from 'vitest';
import { parseWebpHeader } from './webp-header.js';

const fromHex = (hex: string): Uint8Array =>
    Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16));

/** 30 byte pertama berkas WebP yang dihasilkan encoder libwebp sungguhan (Pillow), beserta ukuran berkasnya. */
const FIXTURES = {
    lossy: {
        hex: '524946465e0000005745425056503820520000001005009d012a7b004d00',
        size: 102,
        expected: { width: 123, height: 77 },
    },
    lossless: {
        hex: '5249464624000000574542505650384c170000002f40010b000750942217',
        size: 44,
        expected: { width: 321, height: 45 },
    },
    extended: {
        hex: '524946468800000057454250565038580a000000100000003f0000620000',
        size: 144,
        expected: { width: 64, height: 99 },
    },
} as const;

describe('parseWebpHeader', () => {
    for (const [name, f] of Object.entries(FIXTURES)) {
        it(`membaca ukuran WebP ${name}`, () => {
            expect(parseWebpHeader(fromHex(f.hex), f.size)).toEqual(f.expected);
        });
    }

    it('menolak berkas terpotong (ukuran RIFF tidak cocok)', () => {
        const f = FIXTURES.lossy;
        expect(parseWebpHeader(fromHex(f.hex), f.size - 40)).toBeNull();
    });

    it('menolak PNG, JPEG, dan byte acak yang berpura-pura WebP', () => {
        const png = new Uint8Array(40).fill(0);
        png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const jpeg = new Uint8Array(40).fill(0);
        jpeg.set([0xff, 0xd8, 0xff, 0xe0]);
        expect(parseWebpHeader(png, 40)).toBeNull();
        expect(parseWebpHeader(jpeg, 40)).toBeNull();
        expect(parseWebpHeader(new Uint8Array(10), 10)).toBeNull();
    });

    it('menolak header RIFF/WEBP dengan chunk tak dikenal atau kode frame rusak', () => {
        const unknown = fromHex(FIXTURES.lossy.hex);
        unknown.set([0x58, 0x58, 0x58, 0x58], 12);
        expect(parseWebpHeader(unknown, FIXTURES.lossy.size)).toBeNull();
        const badFrame = fromHex(FIXTURES.lossy.hex);
        badFrame[23] = 0;
        expect(parseWebpHeader(badFrame, FIXTURES.lossy.size)).toBeNull();
    });
});
