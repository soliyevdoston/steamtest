import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect, MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import { ChatService } from '../chat/chat.service';

@WebSocketGateway({ cors: { origin: '*' }, transports: ['websocket', 'polling'] })
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger('AppGateway');

  constructor(
    private readonly jwt: JwtService,
    private readonly chatService: ChatService,
  ) {}

  handleConnection(socket: Socket) {
    const token = String(socket.handshake.auth?.token || socket.handshake.headers?.authorization || '').replace('Bearer ', '');
    if (token) {
      try {
        const payload = this.jwt.verify(token) as any;
        (socket as any).user = payload;
      } catch {}
    }
    this.logger.debug(`Client connected: ${socket.id}`);
  }

  handleDisconnect(socket: Socket) {
    this.logger.debug(`Client disconnected: ${socket.id}`);
  }

  // ─── Test events ───────────────────────────────────────────────────────────

  @SubscribeMessage('join-test')
  handleJoinTest(@MessageBody() room: string, @ConnectedSocket() socket: Socket) {
    socket.join(room);
  }

  @SubscribeMessage('join-test-room')
  handleJoinTestRoom(@MessageBody() room: string, @ConnectedSocket() socket: Socket) {
    socket.join(room);
  }

  emitStartTest(testLogin: string) {
    this.server.to(testLogin).emit('start-test', { testLogin });
  }

  emitStopTest(testLogin: string) {
    this.server.to(testLogin).emit('force-stop-test', { testLogin });
  }

  // ─── Chat events ───────────────────────────────────────────────────────────

  @SubscribeMessage('chat:join')
  handleChatJoin(@MessageBody() data: { roomId: string }, @ConnectedSocket() socket: Socket) {
    socket.join(`chat:${data.roomId}`);
  }

  @SubscribeMessage('chat:send')
  async handleChatSend(
    @MessageBody() data: { roomId: string; text: string; type?: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const user = (socket as any).user;
    if (!user || !data.roomId || !data.text?.trim()) return;

    let senderName = "O'qituvchi";
    if (user.role === 'student') {
      senderName = await this.chatService.getStudentName(user.sub);
    }

    const msg = await this.chatService.saveMessage({
      roomId: data.roomId,
      senderId: user.sub,
      senderName,
      role: user.role || 'student',
      type: data.type || 'text',
      text: String(data.text).trim(),
    });

    this.server.to(`chat:${data.roomId}`).emit('chat:message', msg);
  }

  @SubscribeMessage('chat:edit')
  async handleChatEdit(
    @MessageBody() data: { messageId: string; text: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const user = (socket as any).user;
    if (!user || !data.messageId || !data.text?.trim()) return;

    const existing = await this.chatService.editMessage(data.messageId, user.sub);
    if (!existing || existing.isDeleted) return;

    const updated = await this.chatService.applyEdit(data.messageId, String(data.text).trim());
    this.server.to(`chat:${updated.roomId}`).emit('chat:edited', updated);
  }

  @SubscribeMessage('chat:delete')
  async handleChatDelete(
    @MessageBody() data: { messageId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const user = (socket as any).user;
    if (!user || !data.messageId) return;

    try {
      const deleted = await this.chatService.deleteMessage(
        data.messageId,
        user.sub,
        user.role === 'admin',
      );
      this.server.to(`chat:${deleted.roomId}`).emit('chat:deleted', { messageId: deleted.id });
    } catch {}
  }
}
