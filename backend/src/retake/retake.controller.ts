import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RetakeService } from './retake.service';
import { AdminAuthGuard } from '../common/admin-auth.guard';

@ApiTags('Retake')
@ApiBearerAuth('bearer')
@UseGuards(AdminAuthGuard)
@Controller('api/retake')
export class RetakeController {
  constructor(private readonly retakeService: RetakeService) {}

  @Get()
  @ApiOperation({ summary: 'Qayta yechish so\'rovlari' })
  getAll(@Query('status') status?: string) { return this.retakeService.getAll(status); }

  @Post(':id/approve')
  @ApiOperation({ summary: 'So\'rovni tasdiqlash' })
  approve(@Param('id') id: string) { return this.retakeService.handle(id, 'approved'); }

  @Post(':id/reject')
  @ApiOperation({ summary: 'So\'rovni rad etish' })
  reject(@Param('id') id: string) { return this.retakeService.handle(id, 'rejected'); }

  @Post(':id/handle')
  @ApiOperation({ summary: 'So\'rovni tasdiqlash/rad etish (legacy)' })
  handle(@Param('id') id: string, @Body() body: { status: 'approved' | 'rejected' }) {
    return this.retakeService.handle(id, body.status);
  }
}
