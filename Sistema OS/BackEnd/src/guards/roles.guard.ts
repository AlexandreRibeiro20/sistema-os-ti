import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../common/decorators/permissions.decorator';
import { ROLES_KEY } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles && !requiredPermissions) return true;

    const request = context.switchToHttp().getRequest();
    const userPayload = request['user'];

    if (!userPayload) {
      throw new ForbiddenException('Usuário não autenticado');
    }

    // Busca role completa com permissões
    const user = await this.prisma.user.findUnique({
      where: { id: userPayload.sub },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new ForbiddenException('Usuário inativo ou não encontrado');
    }

    const userRoleSlug = user.role.slug;
    const userPermissions = user.role.permissions.map((rp) => rp.permission.slug);

    // Administrador tem acesso total
    if (userRoleSlug === 'administrador' || userPermissions.includes('admin:all')) {
      return true;
    }

    // Verifica roles
    if (requiredRoles?.length) {
      const hasRole = requiredRoles.includes(userRoleSlug);
      if (!hasRole) {
        throw new ForbiddenException(
          `Acesso negado. Perfil necessário: ${requiredRoles.join(', ')}`,
        );
      }
    }

    // Verifica permissões
    if (requiredPermissions?.length) {
      const hasPermission = requiredPermissions.every((p) => userPermissions.includes(p));
      if (!hasPermission) {
        throw new ForbiddenException(
          `Acesso negado. Permissão necessária: ${requiredPermissions.join(', ')}`,
        );
      }
    }

    return true;
  }
}
