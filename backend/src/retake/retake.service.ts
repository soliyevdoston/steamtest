import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RetakeService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll(status?: string) {
    const where: any = {};
    if (status) where.status = status;
    const requests = await this.prisma.retakeRequest.findMany({
      where,
      orderBy: { requestedAt: 'desc' },
    });
    const enriched = await Promise.all(
      requests.map(async (r) => {
        const student = await this.prisma.student.findUnique({ where: { id: r.studentId }, select: { fullName: true, username: true } });
        const test = await this.prisma.test.findUnique({ where: { id: r.testId }, select: { title: true, testLogin: true } });
        return {
          ...r,
          createdAt: r.requestedAt,
          student: student ? { fullName: student.fullName, username: student.username } : null,
          test: test ? { title: test.title } : null,
        };
      }),
    );
    return enriched;
  }

  async handle(requestId: string, status: 'approved' | 'rejected') {
    const existing = await this.prisma.retakeRequest.findUnique({ where: { id: requestId } });
    if (!existing) throw new NotFoundException('So\'rov topilmadi');
    return this.prisma.retakeRequest.update({
      where: { id: requestId },
      data: { status, resolvedAt: new Date() },
    });
  }
}
