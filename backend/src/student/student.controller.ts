import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StudentService } from './student.service';
import { Public, JwtAuthGuard } from '../common/jwt-auth.guard';

@ApiTags('Student')
@Controller('api/student')
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  @Get('available-tests')
  @Public()
  @ApiOperation({ summary: 'Mavjud testlar (guruh o\'quvchisi yoki umumiy)' })
  getAvailableTests(@Query('studentId') studentId?: string, @Query('groupId') groupId?: string) {
    return this.studentService.getAvailableTests(studentId, groupId);
  }

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Umumiy test kirishi (testLogin + parol + ism)' })
  publicTestLogin(@Body() body: { login: string; password: string; studentName: string; studentId?: string }) {
    return this.studentService.publicTestLogin(body.login, body.password, body.studentName, body.studentId);
  }

  @Post('submit')
  @Public()
  @ApiOperation({ summary: 'Testni topshirish' })
  submitTest(@Body() body: any) { return this.studentService.submitTest(body); }

  @Get('my-results/:studentId')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mening natijalarim' })
  getMyResults(@Param('studentId') studentId: string) { return this.studentService.getMyResults(studentId); }

  @Get('result/:resultId')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Natija detail' })
  getResult(@Param('resultId') resultId: string, @Req() req: any) {
    return this.studentService.getResultById(resultId, req.user?.sub);
  }

  @Post('request-retake')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Qayta yechish so\'rovi' })
  requestRetake(@Body() body: { testId: string }, @Req() req: any) {
    return this.studentService.requestRetake(req.user?.sub, body.testId);
  }
}
