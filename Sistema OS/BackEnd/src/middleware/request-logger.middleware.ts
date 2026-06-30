import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('Request');

  use(req: Request, res: Response, next: NextFunction): void {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const startTime = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const delay = Date.now() - startTime;
      const color =
        statusCode >= 500 ? '🔴' : statusCode >= 400 ? '🟡' : statusCode >= 300 ? '🔵' : '🟢';

      this.logger.log(
        `${color} [${method}] ${originalUrl} → ${statusCode} [${delay}ms] | IP: ${ip}`,
      );
    });

    next();
  }
}
