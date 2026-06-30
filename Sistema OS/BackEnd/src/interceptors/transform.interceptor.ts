import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta?: Record<string, any>;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        // Se já é um objeto de resposta formatado, retorna como está
        if (data && typeof data === 'object' && data.success !== undefined) {
          return data;
        }

        // Extrai meta de paginação se existir
        let meta: Record<string, any> | undefined;
        let responseData = data;

        if (
          data &&
          typeof data === 'object' &&
          data.data !== undefined &&
          data.meta !== undefined
        ) {
          meta = data.meta;
          responseData = data.data;
        }

        return {
          success: true,
          statusCode: response.statusCode,
          message: 'Operação realizada com sucesso',
          data: responseData,
          meta,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
