import { Injectable, Logger } from '@nestjs/common';
import { MediaNotFoundError } from '../domain/media.errors.js';
import { MediaRepository } from '../domain/media.repository.js';
import { ObjectStorage } from './object-storage.js';

@Injectable()
export class DeleteMediaUseCase {
    private readonly logger = new Logger(DeleteMediaUseCase.name);

    constructor(
        private readonly media: MediaRepository,
        private readonly storage: ObjectStorage,
    ) {}

    /**
     * Baris dihapus lebih dulu: bila masih dipakai, repository melempar `MediaInUseError` dan objek di R2
     * tetap utuh. Kalau penghapusan objek gagal setelah itu, yang tersisa hanya objek yatim
     * (bukan baris yang menunjuk ke ketiadaan).
     */
    async execute(id: string): Promise<void> {
        const media = await this.media.findById(id);
        if (!media) throw new MediaNotFoundError();
        await this.media.delete(id);
        try {
            await this.storage.delete(media.key);
        } catch (error) {
            this.logger.warn(
                `Objek ${media.key} gagal dihapus dari R2: ${String(error)}`,
            );
        }
    }
}
