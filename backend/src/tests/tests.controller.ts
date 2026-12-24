import { Controller, Get, Post, Put, Patch, Delete, Param, Body, UseGuards, UseInterceptors, UploadedFile, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { TestsService } from './tests.service';
import { AdminAuthGuard } from '../common/admin-auth.guard';
import { Public } from '../common/jwt-auth.guard';

const docxStorage = diskStorage({
  destination: path.join(process.cwd(), 'uploads'),
  filename: (_, file, cb) => cb(null, `upload_${Date.now()}_${file.originalname}`),
});

const imageStorage = diskStorage({
  destination: path.join(process.cwd(), 'uploads'),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `img-${Date.now()}${ext}`);
  },
});

const solutionStorage = diskStorage({
  destination: path.join(process.cwd(), 'uploads'),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
    cb(null, `solution-${Date.now()}${ext}`);
  },
});

@ApiTags('Tests')
@Controller('api/tests')
export class TestsController {
  constructor(private readonly testsService: TestsService) {}

  @Get()
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Barcha testlar (admin)' })
  getAll() { return this.testsService.getAll(); }

  @Get(':id')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Test (admin)' })
  getById(@Param('id') id: string) { return this.testsService.getById(id); }

  @Post('manual')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Qo\'lda test yaratish' })
  createManual(@Body() body: any) { return this.testsService.createManual(body); }

  @Post('upload')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Word fayldan test yaratish' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: docxStorage, limits: { fileSize: 25 * 1024 * 1024 } }))
  uploadDocx(@Body() body: any, @UploadedFile() file: Express.Multer.File, @Req() req: any) {
    return this.testsService.uploadDocx(body, file, req);
  }

  @Post('upload-preview')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Word fayl preview (saqlamaydi)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: docxStorage, limits: { fileSize: 25 * 1024 * 1024 } }))
  uploadPreview(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    return this.testsService.uploadPreview(file, req);
  }

  @Post('parse-text')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Matndan test yaratish' })
  parseText(@Body() body: any) { return this.testsService.parseText(body); }

  @Post('parse-preview')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Matn preview (saqlamaydi)' })
  parsePreview(@Body() body: { text: string }) { return this.testsService.parsePreview(body.text); }

  @Post('upload-image')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Savol rasmi yuklash' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', {
    storage: imageStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_, file, cb) => {
      file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Faqat rasm fayl') as any, false);
    },
  }))
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new Error('Fayl tanlanmagan');
    const baseUrl = (process.env.BASE_URL || 'https://api.steamtest.uz').replace(/\/+$/, '');
    return { url: `${baseUrl}/uploads/${file.filename}` };
  }

  @Post(':id/upload-solution')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Test uchun yechim hujjati yuklash' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', {
    storage: solutionStorage,
    limits: { fileSize: 25 * 1024 * 1024 },
    fileFilter: (_, file, cb) => {
      const ext = (file.originalname || '').toLowerCase();
      const ok = ext.endsWith('.pdf') || ext.endsWith('.docx') || ext.endsWith('.docm') || ext.endsWith('.doc');
      ok ? cb(null, true) : cb(new Error('Faqat PDF yoki Word fayl') as any, false);
    },
  }))
  uploadSolution(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new Error('Fayl tanlanmagan');
    return this.testsService.uploadSolution(id, file);
  }

  @Delete(':id/solution')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Yechim hujjatini o\'chirish' })
  removeSolution(@Param('id') id: string) { return this.testsService.removeSolution(id); }

  @Post(':id/duplicate')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Testni nusxalash' })
  duplicate(@Param('id') id: string) { return this.testsService.duplicate(id); }

  @Put(':id')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Testni yangilash' })
  update(@Param('id') id: string, @Body() body: any) { return this.testsService.update(id, body); }

  @Delete(':id')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Testni o\'chirish' })
  delete(@Param('id') id: string) { return this.testsService.delete(id); }

  @Post(':id/start')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Testni boshlash' })
  start(@Param('id') id: string) { return this.testsService.startTest(id); }

  @Post(':id/stop')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Testni to\'xtatish' })
  stop(@Param('id') id: string) { return this.testsService.stopTest(id); }

  @Get(':id/stats')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Test statistikasi (qiyinlik darajasi)' })
  getTestStats(@Param('id') id: string) { return this.testsService.getTestStats(id); }

  @Get(':id/results')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Test natijalari' })
  getResults(@Param('id') id: string) { return this.testsService.getResults(id); }

  @Get('results/:resultId')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Natija tahlili' })
  getResultAnalysis(@Param('resultId') resultId: string) { return this.testsService.getResultAnalysis(resultId); }

  @Delete('results/:resultId')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Natijani o\'chirish' })
  deleteResult(@Param('resultId') resultId: string) { return this.testsService.deleteResult(resultId); }

  @Patch('results/:resultId/note')
  @ApiBearerAuth('bearer')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Natijaga izoh' })
  updateResultNote(@Param('resultId') resultId: string, @Body() body: { note: string }) {
    return this.testsService.updateResultNote(resultId, body.note);
  }
}
