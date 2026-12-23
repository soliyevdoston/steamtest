import { Controller, Get, Post, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StudentService } from './student.service';
import { Public, JwtAuthGuard } from '../common/jwt-auth.guard';

@ApiTags('Student')
@Controller('api/student')
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  // ─── Public (Umumiy) ───────────────────────────────────────────────────────

  @Post('public-test-login')
  @Public()
  @ApiOperation({ summary: 'Umumiy test kirishi (testLogin + parol + ism)' })
  publicTestLogin(@Body() body: { testLogin: string; testPassword: string; fullName: string }) {
    return this.studentService.publicTestLogin(body.testLogin, body.testPassword, body.fullName);
  }

  @Post('public-test-submit')
  @Public()
  @ApiOperation({ summary: 'Umumiy testni topshirish' })
  publicTestSubmit(@Body() body: { sessionId: string; answers: Array<{ questionId: number; optionIndex: number }> }) {
    return this.studentService.publicTestSubmit(body.sessionId, body.answers || []);
  }

  // ─── Authenticated (Guruh) ─────────────────────────────────────────────────

  @Get('tests')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mavjud testlar (guruh o\'quvchisi)' })
  getStudentTests(@Req() req: any) {
    return this.studentService.getStudentTests(req.user?.sub);
  }

  @Get('tests/:id')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Test olish (sessiya yaratiladi)' })
  getStudentTest(@Param('id') id: string, @Req() req: any) {
    return this.studentService.getStudentTestById(id, req.user?.sub);
  }

  @Post('tests/:id/submit')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Testni topshirish (guruh)' })
  submitStudentTest(
    @Param('id') testId: string,
    @Body() body: { sessionId: string; answers: Array<{ questionId: number; optionIndex: number }> },
    @Req() req: any,
  ) {
    return this.studentService.submitStudentTest(testId, req.user?.sub, body.sessionId, body.answers || []);
  }

  @Get('results')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mening natijalarim' })
  getMyResults(@Req() req: any) {
    return this.studentService.getMyResults(req.user?.sub);
  }

  @Get('results/:id')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Natija detail' })
  getResult(@Param('id') resultId: string, @Req() req: any) {
    return this.studentService.getResultById(resultId, req.user?.sub);
  }

  @Post('retake')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Qayta yechish so\'rovi' })
  requestRetake(@Body() body: { testId: string; message?: string }, @Req() req: any) {
    return this.studentService.requestRetake(req.user?.sub, body.testId, body.message);
  }

  @Get('me')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mening profilim' })
  getMe(@Req() req: any) {
    return this.studentService.getMe(req.user?.sub);
  }

  @Get('leaderboard')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Guruh reytingi' })
  getLeaderboard(@Req() req: any) {
    return this.studentService.getLeaderboard(req.user?.sub);
  }
}
