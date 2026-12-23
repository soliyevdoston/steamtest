import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateId } from '../common/helpers';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async getHistory(roomId: string, limit = 60) {
    return this.prisma.chatMessage.findMany({
      where: { roomId },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
  }

  async saveMessage(data: {
    roomId: string;
    senderId: string;
    senderName: string;
    role: string;
    type: string;
    text: string;
  }) {
    return this.prisma.chatMessage.create({
      data: { id: generateId(), ...data },
    });
  }

  async editMessage(messageId: string, senderId: string) {
    return this.prisma.chatMessage.findFirst({ where: { id: messageId, senderId } });
  }

  async applyEdit(messageId: string, text: string) {
    return this.prisma.chatMessage.update({
      where: { id: messageId },
      data: { text, editedAt: new Date() },
    });
  }

  async deleteMessage(messageId: string, senderId: string, isAdmin: boolean) {
    const msg = await this.prisma.chatMessage.findUnique({ where: { id: messageId } });
    if (!msg) throw new NotFoundException('Xabar topilmadi');
    if (!isAdmin && msg.senderId !== senderId) throw new ForbiddenException('Ruxsat yo\'q');
    return this.prisma.chatMessage.update({
      where: { id: messageId },
      data: { isDeleted: true },
    });
  }

  async getStudentName(studentId: string): Promise<string> {
    const s = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { fullName: true },
    });
    return s?.fullName || studentId;
  }

  async getStudentGroupId(studentId: string): Promise<string | null> {
    const s = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { groupId: true },
    });
    return s?.groupId || null;
  }

  async getGroupsWithStudents() {
    const groups = await this.prisma.group.findMany({ orderBy: { createdAt: 'asc' } });
    const students = await this.prisma.student.findMany({
      select: { id: true, fullName: true, username: true, groupId: true, groupIds: true },
      orderBy: { fullName: 'asc' },
    });
    return groups.map((g) => ({
      ...g,
      students: students.filter((s) => s.groupId === g.id || s.groupIds.includes(g.id)),
    }));
  }
}
