import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { ChatService } from './chat.service';

@ApiTags('Chat')
@Controller('api/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('messages')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  getHistory(@Query('roomId') roomId: string) {
    if (!roomId) return [];
    return this.chatService.getHistory(roomId);
  }

  @Get('groups')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  getGroupsWithStudents() {
    return this.chatService.getGroupsWithStudents();
  }
}
