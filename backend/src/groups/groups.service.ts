import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateId, generateStudentCredentials } from '../common/helpers';
import { hashPassword } from '../common/password';
import * as ExcelJS from 'exceljs';

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    const groups = await this.prisma.group.findMany({ orderBy: { createdAt: 'desc' } });
    const withCounts = await Promise.all(
      groups.map(async (g) => {
        const count = await this.prisma.student.count({
          where: { OR: [{ groupId: g.id }, { groupIds: { has: g.id } }] },
        });
        return { ...g, studentCount: count };
      }),
    );
    return withCounts;
  }

  async getOne(id: string) {
    const group = await this.prisma.group.findUnique({ where: { id } });
    if (!group) throw new NotFoundException('Guruh topilmadi');
    const students = await this.prisma.student.findMany({
      where: { OR: [{ groupId: id }, { groupIds: { has: id } }] },
      select: { id: true, fullName: true, username: true, plainPass: true, createdAt: true, groupId: true },
      orderBy: { fullName: 'asc' },
    });
    return {
      ...group,
      students: students.map((s) => ({ ...s, isPrimary: s.groupId === id })),
    };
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

    // Remove this group from all students' secondary groupIds
    const withSecondary = await this.prisma.student.findMany({ where: { groupIds: { has: id } } });
    for (const s of withSecondary) {
      await this.prisma.student.update({
        where: { id: s.id },
        data: { groupIds: s.groupIds.filter((gid) => gid !== id) },
      });
    }

    await this.prisma.student.deleteMany({ where: { groupId: id } });
    await this.prisma.group.delete({ where: { id } });
    return { ok: true };
  }

  async addStudentToGroup(groupId: string, studentId: string) {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Guruh topilmadi');

    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    if (!student) throw new NotFoundException("O'quvchi topilmadi");

    if (student.groupId === groupId) throw new BadRequestException("O'quvchi allaqachon bu guruhda");
    if (student.groupIds.includes(groupId)) throw new BadRequestException("O'quvchi allaqachon bu guruhga qo'shilgan");

    await this.prisma.student.update({
      where: { id: studentId },
      data: { groupIds: { push: groupId } },
    });
    return { ok: true };
  }

  async removeStudentFromGroup(groupId: string, studentId: string) {
    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    if (!student) throw new NotFoundException("O'quvchi topilmadi");
    if (student.groupId === groupId) throw new BadRequestException("Asosiy guruhni bu yo'l bilan o'chirib bo'lmaydi");

    await this.prisma.student.update({
      where: { id: studentId },
      data: { groupIds: student.groupIds.filter((id) => id !== groupId) },
    });
    return { ok: true };
  }

  async getAllStudentsNotInGroup(groupId: string) {
    const inGroup = await this.prisma.student.findMany({
      where: { OR: [{ groupId }, { groupIds: { has: groupId } }] },
      select: { id: true },
    });
    const inGroupIds = inGroup.map((s) => s.id);
    return this.prisma.student.findMany({
      where: { id: { notIn: inGroupIds } },
      select: { id: true, fullName: true, username: true, groupId: true },
      orderBy: { fullName: 'asc' },
    });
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

  async getGroupCredentialsXLSX(groupId: string): Promise<{ buffer: Buffer; groupName: string }> {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Guruh topilmadi');

    const students = await this.prisma.student.findMany({
      where: { groupId },
      select: { fullName: true, username: true, plainPass: true },
      orderBy: { fullName: 'asc' },
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SteamTest';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("O'quvchilar");

    sheet.columns = [
      { header: '#', key: 'num', width: 6 },
      { header: 'Ism-Familya', key: 'fullName', width: 28 },
      { header: 'Login', key: 'username', width: 20 },
      { header: 'Parol', key: 'plainPass', width: 18 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, size: 11 };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF18181B' } };
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 22;

    students.forEach((s, i) => {
      const row = sheet.addRow({ num: i + 1, fullName: s.fullName, username: s.username, plainPass: s.plainPass });
      row.height = 18;
      if (i % 2 === 1) {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F4F5' } };
      }
      row.getCell('username').font = { name: 'Courier New', size: 10 };
      row.getCell('plainPass').font = { name: 'Courier New', size: 10 };
    });

    sheet.autoFilter = { from: 'A1', to: 'D1' };

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    return { buffer, groupName: group.name };
  }
}
