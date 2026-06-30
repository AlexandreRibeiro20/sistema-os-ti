import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/ws',
  transports: ['websocket', 'polling'],
})
export class AppGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(AppGateway.name);
  private connectedUsers = new Map<string, string>(); // socketId → userId

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  afterInit(server: Server) {
    this.logger.log('🔌 WebSocket Gateway iniciado');
  }

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token || client.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('jwt.secret'),
      });

      client.data.userId = payload.sub;
      client.data.userRole = payload.role;
      this.connectedUsers.set(client.id, payload.sub);

      // Entra em sala pessoal
      client.join(`user:${payload.sub}`);
      // Entra em sala por role
      client.join(`role:${payload.role}`);

      this.logger.log(`Cliente conectado: ${client.id} (user: ${payload.sub})`);
      client.emit('connected', { message: 'Conectado ao servidor de notificações' });
    } catch (error) {
      this.logger.warn(`Conexão recusada: token inválido (${client.id})`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.connectedUsers.delete(client.id);
    this.logger.log(`Cliente desconectado: ${client.id}`);
  }

  // ─── EVENTOS SUBSCRITOS ─────────────────────────────────────

  @SubscribeMessage('join:chamado')
  handleJoinChamado(@ConnectedSocket() client: Socket, @MessageBody() data: { chamadoId: string }) {
    client.join(`chamado:${data.chamadoId}`);
    client.emit('joined:chamado', { chamadoId: data.chamadoId });
  }

  @SubscribeMessage('leave:chamado')
  handleLeaveChamado(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chamadoId: string },
  ) {
    client.leave(`chamado:${data.chamadoId}`);
  }

  // ─── EMISSORES PÚBLICOS ─────────────────────────────────────

  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  emitToRole(role: string, event: string, data: any) {
    this.server.to(`role:${role}`).emit(event, data);
  }

  emitToChamado(chamadoId: string, event: string, data: any) {
    this.server.to(`chamado:${chamadoId}`).emit(event, data);
  }

  emitToAll(event: string, data: any) {
    this.server.emit(event, data);
  }

  notificarNovoChamado(chamado: any) {
    this.emitToRole('administrador', 'chamado:novo', chamado);
    this.emitToRole('gestor', 'chamado:novo', chamado);
    this.emitToRole('tecnico', 'chamado:novo', chamado);
  }

  notificarStatusAlterado(chamado: any) {
    this.emitToUser(chamado.solicitanteId, 'chamado:status_alterado', chamado);
    if (chamado.tecnicoId) {
      this.emitToUser(chamado.tecnicoId, 'chamado:status_alterado', chamado);
    }
    this.emitToChamado(chamado.id, 'chamado:atualizado', chamado);
  }

  notificarNovoCometario(chamadoId: string, comentario: any) {
    this.emitToChamado(chamadoId, 'chamado:novo_comentario', comentario);
  }

  getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }
}
