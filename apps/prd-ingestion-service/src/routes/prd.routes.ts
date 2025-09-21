import { Router, Request, Response, NextFunction } from 'express';
import { prdService } from '../services/prd.service';
import {
  uploadPRDSchema,
  analyzePRDSchema,
  updateStatusSchema,
  paginationSchema,
  searchSchema,
  prdIdSchema,
} from '../utils/validation';
import { UploadPRDRequest, AnalyzePRDRequest, UpdateStatusRequest } from '../types/prd.types';

const router = Router();

/**
 * Validation middleware
 */
const validate = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.details.map((detail: any) => detail.message),
          requestId: req.requestId,
        });
      }
      req.body = value;
      next();
    } catch (err) {
      next(err);
    }
  };
};

const validateParams = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error, value } = schema.validate(req.params);
      if (error) {
        return res.status(400).json({
          error: 'Invalid parameters',
          details: error.details.map((detail: any) => detail.message),
          requestId: req.requestId,
        });
      }
      req.params = value;
      next();
    } catch (err) {
      next(err);
    }
  };
};

const validateQuery = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error, value } = schema.validate(req.query);
      if (error) {
        return res.status(400).json({
          error: 'Invalid query parameters',
          details: error.details.map((detail: any) => detail.message),
          requestId: req.requestId,
        });
      }
      req.query = value;
      next();
    } catch (err) {
      next(err);
    }
  };
};

/**
 * POST /api/prd/upload - Upload PRD document
 */
router.post('/upload', validate(uploadPRDSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const uploadRequest: UploadPRDRequest = req.body;
    // For now, use a default user ID - this will be replaced with actual auth
    const userId = req.headers['x-user-id'] as string || 'default-user';

    const prd = await prdService.uploadPRD(uploadRequest, userId);

    res.status(201).json({
      success: true,
      data: {
        id: prd.id,
        status: prd.status,
        message: 'PRD uploaded successfully',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd/search?q=query - Search PRDs
 */
router.get('/search', validateQuery(searchSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q: query, page, limit } = req.query as unknown as { q: string; page: number; limit: number };

    const result = await prdService.searchPRDs(query, page, limit);

    res.status(200).json({
      success: true,
      data: result.prds,
      pagination: {
        page: result.page,
        limit,
        total: result.total,
        totalPages: result.totalPages,
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        query,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd/stats - Get PRD statistics
 */
router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await prdService.getStats();

    res.status(200).json({
      success: true,
      data: stats,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd/events/recent - Get recent events (for debugging)
 */
router.get('/events/recent', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit = 10 } = req.query;
    const events = prdService.getRecentEvents(Number(limit));

    res.status(200).json({
      success: true,
      data: events,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        limit: Number(limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd/:id - Retrieve PRD and analysis results
 */
router.get('/:id', validateParams(prdIdSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const prd = await prdService.getPRDById(id);

    if (!prd) {
      return res.status(404).json({
        success: false,
        error: 'PRD not found',
        requestId: req.requestId,
      });
    }

    res.status(200).json({
      success: true,
      data: prd,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd - Get all PRDs with pagination
 */
router.get('/', validateQuery(paginationSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const result = await prdService.getAllPRDs(page, limit);

    res.status(200).json({
      success: true,
      data: result.prds,
      pagination: {
        page: result.page,
        limit,
        total: result.total,
        totalPages: result.totalPages,
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/prd/:id/analyze - Trigger requirement analysis
 */
router.post('/:id/analyze',
  validateParams(prdIdSchema),
  validate(analyzePRDSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const analyzeRequest: AnalyzePRDRequest = req.body;

      const prd = await prdService.analyzePRD(id, analyzeRequest);

      res.status(200).json({
        success: true,
        data: {
          id: prd.id,
          status: prd.status,
          requirementsCount: prd.requirements?.length || 0,
          analysisStartedAt: prd.analyzedAt,
        },
        metadata: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/prd/:id/requirements - Get structured requirements
 */
router.get('/:id/requirements', validateParams(prdIdSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { category } = req.query;

    let requirements;
    if (category && ['must', 'should', 'could', 'wont'].includes(category as string)) {
      requirements = await prdService.getRequirementsByCategory(id, category as any);
    } else {
      requirements = await prdService.getRequirements(id);
    }

    res.status(200).json({
      success: true,
      data: requirements,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        total: requirements.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/prd/:id/status - Update processing status
 */
router.put('/:id/status',
  validateParams(prdIdSchema),
  validate(updateStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { status, error }: UpdateStatusRequest = req.body;

      const prd = await prdService.updatePRDStatus(id, status, error);

      res.status(200).json({
        success: true,
        data: {
          id: prd.id,
          status: prd.status,
          error: prd.error,
        },
        metadata: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/prd/:id - Delete PRD
 */
router.delete('/:id', validateParams(prdIdSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const deleted = await prdService.deletePRD(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'PRD not found',
        requestId: req.requestId,
      });
    }

    res.status(200).json({
      success: true,
      data: { message: 'PRD deleted successfully' },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd/:id/status - Get processing status
 */
router.get('/:id/status', validateParams(prdIdSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const status = await prdService.getProcessingStatus(id);

    res.status(200).json({
      success: true,
      data: status,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/prd/:id/events - Get events for specific PRD (for debugging)
 */
router.get('/:id/events', validateParams(prdIdSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const events = prdService.getEventsForPRD(id);

    res.status(200).json({
      success: true,
      data: events,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        prdId: id,
      },
    });
  } catch (error) {
    next(error);
  }
});

export { router as prdRoutes };