import { Module } from '@nestjs/common';
import { TestsController } from './tests.controller';
import { TestsService } from './tests.service';
import { GatewayModule } from '../gateway/gateway.module';

@Module({ imports: [GatewayModule], controllers: [TestsController], providers: [TestsService] })
export class TestsModule {}
