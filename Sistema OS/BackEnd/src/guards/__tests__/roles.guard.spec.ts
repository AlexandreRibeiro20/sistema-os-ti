import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../roles.guard';
import { PrismaService } from '../../prisma/prisma.service';
import {
  createMockPrisma,
  mockUser,
  mockAdminRole,
  mockUserRole,
} from '../../prisma/__tests__/prisma-mock.factory';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let prisma: ReturnType<typeof createMockPrisma>;
  let reflector: Reflector;

  beforeEach(() => {
    prisma = createMockPrisma();
    reflector = new Reflector();
    guard = new RolesGuard(reflector, prisma as any);
  });

  function createContext(overrides: Record<string, any> = {}) {
    const handler = overrides.handler || (() => {});
    handler.__proto__ = Function.prototype;
    const cls = overrides.class || class {};
    return {
      getHandler: () => handler,
      getClass: () => cls,
      switchToHttp: () => ({
        getRequest: () => ({
          user:
            'user' in overrides
              ? overrides.user
              : { sub: mockUser.id, email: mockUser.email, role: 'administrador' },
        }),
      }),
    } as any;
  }

  it('deve permitir acesso quando não há roles ou permissões requeridas', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const result = await guard.canActivate(createContext());
    expect(result).toBe(true);
  });

  it('deve permitir acesso a administrador (bypass total)', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: string) => {
      if (key === 'roles') return ['gestor'];
      if (key === 'permissions') return ['users:manage'];
      return undefined;
    });

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...mockUser,
      role: {
        ...mockAdminRole,
        permissions: [{ permission: { slug: 'admin:all' } }],
      },
    });

    const result = await guard.canActivate(createContext());
    expect(result).toBe(true);
  });

  it('deve permitir acesso com role correta', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: string) => {
      if (key === 'roles') return ['gestor'];
      return undefined;
    });

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...mockUser,
      role: {
        ...mockUserRole,
        slug: 'gestor',
        permissions: [{ permission: { slug: 'users:read' } }],
      },
    });

    const result = await guard.canActivate(createContext());
    expect(result).toBe(true);
  });

  it('deve negar acesso com role incorreta', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: string) => {
      if (key === 'roles') return ['gestor'];
      return undefined;
    });

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...mockUser,
      role: { ...mockUserRole, slug: 'usuario' },
    });

    await expect(guard.canActivate(createContext())).rejects.toThrow(ForbiddenException);
  });

  it('deve permitir acesso com permissão correta', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: string) => {
      if (key === 'permissions') return ['chamados:read'];
      return undefined;
    });

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...mockUser,
      role: mockUserRole,
    });

    const result = await guard.canActivate(createContext());
    expect(result).toBe(true);
  });

  it('deve negar acesso sem permissão necessária', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: string) => {
      if (key === 'permissions') return ['users:manage'];
      return undefined;
    });

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...mockUser,
      role: mockUserRole,
    });

    await expect(guard.canActivate(createContext())).rejects.toThrow(ForbiddenException);
  });

  it('deve negar acesso sem usuário autenticado', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    const ctx = createContext({ user: undefined });

    await expect(guard.canActivate(ctx)).rejects.toThrow('Usuário não autenticado');
  });

  it('deve negar acesso a usuário inativo', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['usuario']);

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...mockUser,
      isActive: false,
      role: mockUserRole,
    });

    await expect(guard.canActivate(createContext())).rejects.toThrow('Usuário inativo');
  });
});
