import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ServeStaticModule } from '@nestjs/serve-static';
import { JwtModule } from '@nestjs/jwt';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { GatewayModule } from './gateway/gateway.module';
import { AuthModule } from './auth/auth.module';
import { GroupsModule } from './groups/groups.module';
import { TestsModule } from './tests/tests.module';
import { StudentModule } from './student/student.module';
import { RetakeModule } from './retake/retake.module';
import { ChatModule } from './chat/chat.module';
import { JwtAuthGuard } from './common/jwt-auth.guard';

const jwtSecret = String(process.env.JWT_SECRET || 'steamtest_default_secret_32chars__');

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({ global: true, secret: jwtSecret, signOptions: { expiresIn: '7d' } }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: { index: false, dotfiles: 'deny', setHeaders: (res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); res.setHeader('Accept-Ranges', 'bytes'); } },
    }),
    PrismaModule,
    GatewayModule,
    HealthModule,
    AuthModule,
    GroupsModule,
    TestsModule,
    StudentModule,
    RetakeModule,
    ChatModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
