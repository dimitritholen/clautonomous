import { Router, Request, Response } from 'express';
import { WorkflowService } from '../services/workflow.service';
import { DataStoreService } from '../services/data-store.service';
import { EventService } from '../services/event.service';
import { DecisionType } from '../types/workflow.types';

const router = Router();

// Initialize services
const dataStore = new DataStoreService();
const eventService = new EventService(dataStore);
const workflowService = new WorkflowService(dataStore, eventService);

// ====================
// Workflow Management
// ====================

/**
 * GET /api/workflows/:id
 * Get workflow details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const workflow = await dataStore.getWorkflow(id);
    if (!workflow) {
      return res.status(404).json({
        error: 'Workflow not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Get associated tasks
    const tasks = await dataStore.getProjectTasks(workflow.projectId);

    res.json({
      success: true,
      data: {
        workflow,
        tasks: tasks.length,
        tasksCompleted: tasks.filter(t => t.status === 'completed').length,
        tasksInProgress: tasks.filter(t => t.status === 'in_progress').length,
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting workflow:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/workflows
 * Create a new workflow for a project
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { projectId, userId } = req.body;

    if (!projectId || !userId) {
      return res.status(400).json({
        error: 'projectId and userId are required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const workflowId = await workflowService.createProjectWorkflow(
      projectId,
      userId
    );

    res.status(201).json({
      success: true,
      data: {
        workflowId,
        projectId,
        status: 'created',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error creating workflow:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/workflows/:id/start
 * Start a workflow
 */
router.post('/:id/start', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        error: 'userId is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await workflowService.startWorkflow(id, userId);

    res.json({
      success: true,
      data: {
        workflowId: id,
        status: 'started',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error starting workflow:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/workflows/:id/approve
 * Approve a human checkpoint
 */
router.post('/:id/approve', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { checkpointId, userId, notes } = req.body;

    if (!checkpointId || !userId) {
      return res.status(400).json({
        error: 'checkpointId and userId are required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await workflowService.approveCheckpoint(checkpointId, userId, notes);

    res.json({
      success: true,
      data: {
        workflowId: id,
        checkpointId,
        status: 'approved',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error approving checkpoint:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/workflows/:id/decisions
 * Make an autonomous decision
 */
router.post('/:id/decisions', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { decisionType, context } = req.body;

    if (!decisionType) {
      return res.status(400).json({
        error: 'decisionType is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const decision = await workflowService.makeAutonomousDecision(
      id,
      decisionType as DecisionType,
      context || {}
    );

    res.json({
      success: true,
      data: decision,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error making decision:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * PATCH /api/workflows/:id
 * Update workflow status or configuration
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate workflow exists
    const workflow = await dataStore.getWorkflow(id);
    if (!workflow) {
      return res.status(404).json({
        error: 'Workflow not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await dataStore.updateWorkflow(id, updates);

    res.json({
      success: true,
      data: {
        workflowId: id,
        updated: Object.keys(updates),
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating workflow:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/workflows/:id/status
 * Get workflow status and metrics
 */
router.get('/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const workflow = await dataStore.getWorkflow(id);
    if (!workflow) {
      return res.status(404).json({
        error: 'Workflow not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const tasks = await dataStore.getProjectTasks(workflow.projectId);
    const completedTasks = tasks.filter(t => t.status === 'completed');
    const failedTasks = tasks.filter(t => t.status === 'failed');

    const progress =
      tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0;

    res.json({
      success: true,
      data: {
        workflowId: id,
        status: workflow.status,
        phase: workflow.phase,
        progress: Math.round(progress),
        tasks: {
          total: tasks.length,
          completed: completedTasks.length,
          failed: failedTasks.length,
          inProgress: tasks.filter(t => t.status === 'in_progress').length,
          pending: tasks.filter(t => t.status === 'pending').length,
        },
        checkpoints: workflow.checkpoints.length,
        startedAt: workflow.startedAt,
        estimatedCompletion: workflow.completedAt,
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting workflow status:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

export { router as workflowRoutes };
