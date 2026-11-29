import { Injectable, Logger } from '@nestjs/common';
import { MediaRepository } from '../domain/media.repository.js';
import { MediaSettings } from './media-settings.js';
import { ObjectStorage } from './object-storage.js';

/**
 * Membuang upload yang tidak pernah dikonfirmasi (tab ditutup, jaringan putus) supaya R2 tidak menumpuk
 * sampah. Aman dijalankan di banyak instance: `DELETE ... RETURNING` membuat tiap baris hanya diproses satu
 * instance. Mengembalikan jumlah upload yatim yang dibuang.
 */
@Injectable()
export class CleanupOrphanUploadsUseCase {
    private readonly logger = new Logger(CleanupOrphanUploadsUseCase.name);

    constructor(
        private readonly media: MediaRepository,
        private readonly storage: ObjectStorage,
        private readonly settings: MediaSettings,
    ) {}

    async execute(now: Date = new Date()): Promise<number> {
        const before = new Date(now.getTime() - this.settings.pendingTtlMs);
        const keys = await this.media.deleteStalePending(before);
        for (const key of keys) {
            try {
                await this.storage.delete(key);
            } catch (error) {
                this.logger.warn(`Objek ${key} gagal dihapus: ${String(error)}`);
            }
        }
        return keys.length;
    }
}
