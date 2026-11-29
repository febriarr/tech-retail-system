import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Satu-satunya folder di luar client/ yang boleh dibaca client: kontrak bersama (zod + tipe).
const sharedRoot = path.resolve(import.meta.dirname, '../shared');

export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: { '@': path.resolve(import.meta.dirname, 'src'), '@shared': sharedRoot },
        // shared/ memakai zod milik client (bukan zod backend), sehingga bundle client tidak bergantung pada node_modules backend
        dedupe: ['zod'],
    },
    build: { outDir: 'dist', emptyOutDir: true },
    server: {
        proxy: { '/api': 'http://localhost:3000' },
        // dev server hanya boleh menyajikan client/ dan shared/ -- kode backend (src/) tidak pernah bisa diambil browser
        fs: { strict: true, allow: [import.meta.dirname, sharedRoot] },
    },
});
