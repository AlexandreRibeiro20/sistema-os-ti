import { Injectable, LoggerService } from '@nestjs/common';
import { appLogger, accessLogger } from './winston.config';

@Injectable()
export class WinstonLoggerService implements LoggerService {
  private ctx: string;

  setContext(context: string) {
    this.ctx = context;
  }

  log(message: any, context?: string, ...args: any[]) {
    appLogger.info(message, { context: context || this.ctx });
  }

  warn(message: any, context?: string, ...args: any[]) {
    appLogger.warn(message, { context: context || this.ctx });
  }

  error(message: any, stack?: string, context?: string, ...args: any[]) {
    appLogger.error(message, { context: context || this.ctx, trace: stack });
  }

  debug(message: any, context?: string, ...args: any[]) {
    appLogger.debug(message, { context: context || this.ctx });
  }

  verbose(message: any, context?: string, ...args: any[]) {
    appLogger.verbose(message, { context: context || this.ctx });
  }

  access(message: string) {
    accessLogger.info(message);
  }
}
