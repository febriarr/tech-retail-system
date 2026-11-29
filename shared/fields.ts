import { z } from 'zod';

/** Field yang dipakai berulang di banyak kontrak. */
export const passwordField = z.string().min(8).max(128);

export const slugField = z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug hanya huruf kecil, angka, dan -')
    .min(2)
    .max(60);
