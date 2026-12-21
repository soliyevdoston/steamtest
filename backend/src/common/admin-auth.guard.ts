import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = String(request.headers?.authorization || '');
    if (!authHeader.startsWith('Bearer ')) throw new UnauthorizedException('Token topilmadi');

    try {
      const token = authHeader.slice(7);
      const payload = this.jwt.verify(token) as any;
      if (payload.role !== 'admin') throw new UnauthorizedException('Admin ruxsati kerak');
      request.user = payload;
      return true;
    } catch (e: any) {
      throw new UnauthorizedException(e.message || 'Token yaroqsiz');
    }
  }
}
