import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateId, generateStudentCredentials } from '../common/helpers';
import { hashPassword } from '../common/password';

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    const groups = await this.prisma.group.findMany({ orderBy: { createdAt: 'desc' } });
    const withCounts = await Promise.all(
      groups.map(async (g) => {
        const count = await this.prisma.student.count({ where: { groupId: g.id } });
        return { ...g, studentCount: count };
      }),
    );
    return withCounts;
  }

  async getOne(id: string) {
    const group = await this.prisma.group.findUnique({ where: { id } });
    if (!group) throw new NotFoundException('Guruh topilmadi');
    const students = await this.prisma.student.findMany({
      where: { groupId: id },
      select: { id: true, fullName: true, username: true, plainPass: true, createdAt: true },
      orderBy: { fullName: 'asc' },
    });
    return { ...group, students };
  }

  async create(name: string) {
    if (!name?.trim()) throw new BadRequestException('Guruh nomi kiritilmagan');
    return this.prisma.group.create({ data: { id: generateId(), name: name.trim() } });
  }

  async update(id: string, name: string) {
    if (!name?.trim()) throw new BadRequestException('Guruh nomi kiritilmagan');
    const existing = await this.prisma.group.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Guruh topilmadi');
    return this.prisma.group.update({ where: { id }, data: { name: name.trim() } });
  }

  async delete(id: string) {
    const existing = await this.prisma.group.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Guruh topilmadi');
    await this.prisma.student.deleteMany({ where: { groupId: id } });
    await this.prisma.group.delete({ where: { id } });
    return { ok: true };
  }

  async addStudent(groupId: string, fullName: string) {
    if (!fullName?.trim()) throw new BadRequestException('Ism-familya kiritilmagan');
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Guruh topilmadi');

    let { username, plainPass } = generateStudentCredentials(fullName.trim());

    // username band bo'lsa, boshqasini yaratamiz
    let attempt = 0;
    while (true) {
      const taken = await this.prisma.student.findFirst({ where: { username: { equals: username, mode: 'insensitive' } } });
      if (!taken) break;
      const creds = generateStudentCredentials(fullName.trim());
      username = creds.username;
      plainPass = creds.plainPass;
      if (++attempt > 10) throw new BadRequestException('Username yaratishda xato, qaytadan urinib ko\'ring');
    }

    const hashed = await hashPassword(plainPass);
    const student = await this.prisma.student.create({
      data: { id: generateId(), groupId, fullName: fullName.trim(), username, password: hashed, plainPass },
    });
    return { id: student.id, fullName: student.fullName, username: student.username, plainPass, groupId };
  }

  async addStudentsBulk(groupId: string, fullNames: string[]) {
    if (!Array.isArray(fullNames) || fullNames.length === 0) throw new BadRequestException('O\'quvchilar ro\'yxati bo\'sh');
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Guruh topilmadi');

    const results = [];
    for (const name of fullNames) {
      if (!name?.trim()) continue;
      try {
        const s = await this.addStudent(groupId, name.trim());
        results.push(s);
      } catch {}
    }
    return results;
  }

  async deleteStudent(studentId: string) {
    const existing = await this.prisma.student.findUnique({ where: { id: studentId } });
    if (!existing) throw new NotFoundException('O\'quvchi topilmadi');
    await this.prisma.student.delete({ where: { id: studentId } });
    return { ok: true };
  }

  async getGroupCredentialsCSV(groupId: string): Promise<string> {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Guruh topilmadi');
    const students = await this.prisma.student.findMany({
      where: { groupId },
      select: { fullName: true, username: true, plainPass: true },
      orderBy: { fullName: 'asc' },
    });
    const rows = ['Ism-Familya,Login,Parol', ...students.map((s) => `"${s.fullName}","${s.username}","${s.plainPass}"`)];
    return rows.join('\n');
  }
}
