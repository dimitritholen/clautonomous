import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export const requestId = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  req.requestId = randomUUID();
  res.setHeader('X-Request-ID', req.requestId);
  next();
};
