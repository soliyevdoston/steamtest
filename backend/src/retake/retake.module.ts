import { Module } from '@nestjs/common';
import { RetakeController } from './retake.controller';
import { RetakeService } from './retake.service';

@Module({ controllers: [RetakeController], providers: [RetakeService] })
export class RetakeModule {}
