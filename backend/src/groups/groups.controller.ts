import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { GroupsService } from './groups.service';
import { AdminAuthGuard } from '../common/admin-auth.guard';
import { Response } from 'express';

@ApiTags('Groups')
@ApiBearerAuth('bearer')
@UseGuards(AdminAuthGuard)
@Controller('api/groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Get()
  @ApiOperation({ summary: 'Barcha guruhlar' })
  getAll() { return this.groupsService.getAll(); }

  @Get(':id')
  @ApiOperation({ summary: 'Guruh + o\'quvchilar' })
  getOne(@Param('id') id: string) { return this.groupsService.getOne(id); }

  @Post()
  @ApiOperation({ summary: 'Guruh yaratish' })
  create(@Body() body: { name: string }) { return this.groupsService.create(body.name); }

  @Put(':id')
  @ApiOperation({ summary: 'Guruh nomini o\'zgartirish' })
  update(@Param('id') id: string, @Body() body: { name: string }) { return this.groupsService.update(id, body.name); }

  @Delete(':id')
  @ApiOperation({ summary: 'Guruhni o\'chirish' })
  delete(@Param('id') id: string) { return this.groupsService.delete(id); }

  @Post(':id/students')
  @ApiOperation({ summary: 'O\'quvchi qo\'shish' })
  addStudent(@Param('id') id: string, @Body() body: { fullName: string }) {
    return this.groupsService.addStudent(id, body.fullName);
  }

  @Post(':id/students/bulk')
  @ApiOperation({ summary: 'Ko\'p o\'quvchi qo\'shish' })
  addStudentsBulk(@Param('id') id: string, @Body() body: { fullNames: string[] }) {
    return this.groupsService.addStudentsBulk(id, body.fullNames);
  }

  @Delete('students/:studentId')
  @ApiOperation({ summary: 'O\'quvchini o\'chirish' })
  deleteStudent(@Param('studentId') studentId: string) {
    return this.groupsService.deleteStudent(studentId);
  }

  @Post(':id/members/:studentId')
  @ApiOperation({ summary: 'Mavjud o\'quvchini qo\'shimcha guruhga qo\'shish' })
  addStudentToGroup(@Param('id') groupId: string, @Param('studentId') studentId: string) {
    return this.groupsService.addStudentToGroup(groupId, studentId);
  }

  @Delete(':id/members/:studentId')
  @ApiOperation({ summary: 'O\'quvchini qo\'shimcha guruhdan chiqarish' })
  removeStudentFromGroup(@Param('id') groupId: string, @Param('studentId') studentId: string) {
    return this.groupsService.removeStudentFromGroup(groupId, studentId);
  }

  @Get(':id/available-students')
  @ApiOperation({ summary: 'Bu guruhda bo\'lmagan o\'quvchilar' })
  getAvailableStudents(@Param('id') groupId: string) {
    return this.groupsService.getAllStudentsNotInGroup(groupId);
  }

  @Get(':id/credentials.xlsx')
  @ApiOperation({ summary: 'O\'quvchilar login/parollarini Excel yuklab olish' })
  async downloadXLSX(@Param('id') id: string, @Res() res: Response) {
    const { buffer, groupName } = await this.groupsService.getGroupCredentialsXLSX(id);
    const safeName = groupName.replace(/[^\wЀ-ӿ\s-]/g, '').trim() || id;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(safeName)}-credentials.xlsx"`);
    res.end(buffer);
  }
}
