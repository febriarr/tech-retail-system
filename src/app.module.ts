import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { EnvModule } from './config/env.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { TransactionModule } from './modules/transaction/transaction.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';

@Module({
    imports: [
        DatabaseModule,
        EnvModule,
        TransactionModule,
        IdentityModule,
        MediaModule,
        CatalogModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
