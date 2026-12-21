import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { normalizePrincipal } from '../common/helpers';
import { comparePassword } from '../common/password';

@Injectable()
export class AuthService {
  private readonly adminUsername: string;
  private readonly adminPassword: string;

  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {
    this.adminUsername = String(process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    this.adminPassword = String(process.env.ADMIN_PASSWORD || 'admin123').trim();
  }

  async adminLogin(username: string, password: string) {
    const u = normalizePrincipal(username);
    if (!u || !password) throw new BadRequestException('Login va parol kiritilmagan');
    if (u !== this.adminUsername || password !== this.adminPassword) {
      throw new UnauthorizedException('Login yoki parol xato');
    }
    const accessToken = this.jwt.sign({ sub: 'admin', role: 'admin' });
    return { accessToken, role: 'admin', username: this.adminUsername };
  }

  async studentLogin(username: string, password: string) {
    const normalized = normalizePrincipal(username);
    if (!normalized || !password) throw new BadRequestException('Login yoki parol kiritilmagan');

    const student = await this.prisma.student.findFirst({
      where: { username: { equals: normalized, mode: 'insensitive' } },
    });
    if (!student) throw new UnauthorizedException('Login yoki parol xato');

    const ok = await comparePassword(password, student.password);
    if (!ok) throw new UnauthorizedException('Login yoki parol xato');

    const accessToken = this.jwt.sign({ sub: student.id, role: 'student' });
    return {
      accessToken,
      role: 'student',
      id: student.id,
      fullName: student.fullName,
      username: student.username,
      groupId: student.groupId,
    };
  }
}
