import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from '../jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: JwtService;
  let configService: ConfigService;
  let reflector: Reflector;

  beforeEach(() => {
    jwtService = new JwtService({ secret: 'test-secret' });
    reflector = new Reflector();
    configService = { get: jest.fn().mockReturnValue('test-secret') } as any;
    guard = new JwtAuthGuard(jwtService, configService, reflector);
  });

  function createContext(token?: string, isPublic = false) {
    const handler = () => {};
    return {
      getHandler: () => handler,
      getClass: () => class {},
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: token ? `Bearer ${token}` : undefined },
        }),
      }),
    } as any;
  }

  it('deve permitir acesso a rotas públicas', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    const result = await guard.canActivate(createContext());
    expect(result).toBe(true);
  });

  it('deve permitir acesso com token válido', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const token = await jwtService.signAsync({
      sub: 'user-id',
      email: 'test@test.com',
      role: 'usuario',
    });
    const ctx = createContext(token);

    const result = await guard.canActivate(ctx);

    expect(result).toBe(true);
  });

  it('deve negar acesso sem token', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);

    await expect(guard.canActivate(createContext())).rejects.toThrow(UnauthorizedException);
  });

  it('deve negar acesso com token inválido', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);

    await expect(guard.canActivate(createContext('invalid-token'))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('deve negar acesso com token expirado', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const jwtServiceShort = new JwtService({ secret: 'test-secret' });
    const token = await jwtServiceShort.signAsync(
      { sub: 'user-id', email: 'test@test.com', role: 'usuario' },
      { expiresIn: '0s' },
    );

    // Wait a bit to ensure expiry
    await new Promise((r) => setTimeout(r, 100));
    const guard2 = new JwtAuthGuard(jwtServiceShort, configService, reflector);

    await expect(guard2.canActivate(createContext(token))).rejects.toThrow(UnauthorizedException);
  });

  it('deve extrair token do header Bearer corretamente', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const token = await jwtService.signAsync({
      sub: 'user-id',
      email: 'test@test.com',
      role: 'usuario',
    });
    const ctx = createContext(token);

    const result = await guard.canActivate(ctx);

    expect(result).toBe(true);
  });
});
