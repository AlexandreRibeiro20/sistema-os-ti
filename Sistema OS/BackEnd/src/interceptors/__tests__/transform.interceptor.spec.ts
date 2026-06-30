import { TransformInterceptor } from '../transform.interceptor';
import { of } from 'rxjs';

describe('TransformInterceptor', () => {
  let interceptor: TransformInterceptor<any>;

  beforeEach(() => {
    interceptor = new TransformInterceptor();
  });

  function createContext(statusCode: number = 200) {
    return {
      switchToHttp: () => ({
        getResponse: () => ({ statusCode }),
      }),
    } as any;
  }

  function createCallHandler(data: any) {
    return { handle: () => of(data) };
  }

  it('deve transformar resposta simples', (done) => {
    interceptor
      .intercept(createContext(200), createCallHandler({ id: 1, nome: 'Teste' }))
      .subscribe((res) => {
        expect(res.success).toBe(true);
        expect(res.statusCode).toBe(200);
        expect(res.data.id).toBe(1);
        expect(res.timestamp).toBeDefined();
        done();
      });
  });

  it('deve manter resposta já formatada (com success)', (done) => {
    interceptor
      .intercept(createContext(200), createCallHandler({ success: true, data: 'custom' }))
      .subscribe((res) => {
        expect(res.success).toBe(true);
        expect(res.data).toBe('custom');
        done();
      });
  });

  it('deve extrair meta de paginação', (done) => {
    interceptor
      .intercept(
        createContext(200),
        createCallHandler({
          data: [{ id: 1 }],
          meta: {
            total: 1,
            page: 1,
            limit: 15,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        }),
      )
      .subscribe((res) => {
        expect(res.meta).toBeDefined();
        expect(res.meta.total).toBe(1);
        expect(res.data).toHaveLength(1);
        done();
      });
  });

  it('deve funcionar com array vazio', (done) => {
    interceptor.intercept(createContext(200), createCallHandler([])).subscribe((res) => {
      expect(res.success).toBe(true);
      expect(res.data).toEqual([]);
      done();
    });
  });

  it('deve funcionar com null', (done) => {
    interceptor.intercept(createContext(200), createCallHandler(null)).subscribe((res) => {
      expect(res.success).toBe(true);
      expect(res.data).toBeNull();
      done();
    });
  });
});
