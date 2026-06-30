import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { WinstonLoggerService } from '../logger/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: WinstonLoggerService) {
    this.logger.setContext('HTTP');
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip } = request;
    const userAgent = request.get('user-agent') || '';
    const user = request.user?.email || request.user?.id || '-';
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const delay = Date.now() - startTime;
          const status = response.statusCode;
          const msg = `${method} ${url} ${status} ${delay}ms ${ip} "${userAgent}" user=${user}`;
          this.logger.access(msg);
          this.logger.log(msg);
        },
        error: (error) => {
          const delay = Date.now() - startTime;
          const status = error.status || 500;
          const msg = `${method} ${url} ${status} ${delay}ms ${ip} "${userAgent}" user=${user}`;
          this.logger.access(msg);
          this.logger.error(`${msg} user=${user}`, error.stack, 'Intercept');
        },
      }),
    );
  }
}
