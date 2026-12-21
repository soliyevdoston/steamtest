import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect, MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';

@WebSocketGateway({ cors: { origin: '*' }, transports: ['websocket', 'polling'] })
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger('AppGateway');

  constructor(private readonly jwt: JwtService) {}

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
}
