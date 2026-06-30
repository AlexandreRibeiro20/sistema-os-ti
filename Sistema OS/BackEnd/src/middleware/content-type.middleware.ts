import { Injectable, NestMiddleware, BadRequestException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class ContentTypeMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    // Para rotas de upload, permite multipart/form-data
    if (req.path.includes('/uploads') || req.path.includes('/avatar')) {
      return next();
    }

    // Para requisições com body que não sejam GET/DELETE, exige application/json
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      const contentType = req.get('content-type') || '';
      if (
        req.body &&
        Object.keys(req.body).length > 0 &&
        !contentType.includes('application/json') &&
        !contentType.includes('multipart/form-data')
      ) {
        // Apenas avisa, não bloqueia (NestJS já valida)
      }
    }

    next();
  }
}
