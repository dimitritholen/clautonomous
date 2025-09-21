import { Router, Request, Response } from 'express';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'prd-ingestion-service',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    requestId: req.requestId,
  });
});

router.get('/ready', (req: Request, res: Response) => {
  // Add database connectivity checks here when database is implemented
  res.status(200).json({
    status: 'ready',
    service: 'prd-ingestion-service',
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  });
});

export { router as healthRoutes };