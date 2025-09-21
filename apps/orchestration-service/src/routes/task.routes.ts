import { Router, Request, Response } from 'express';
import { TaskService } from '../services/task.service';
import { DataStoreService } from '../services/data-store.service';
import { EventService } from '../services/event.service';
import { TaskStatus, TaskOutput, TaskError } from '@ultrathink/shared-types';

const router = Router();

// Initialize services
const dataStore = new DataStoreService();
const eventService = new EventService(dataStore);
const taskService = new TaskService(dataStore, eventService);

// ====================
// Task Management
// ====================

/**
 * GET /api/tasks
 * Get tasks with filtering and pagination
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      projectId,
      status,
      type,
      assignedTo,
      page = 1,
      limit = 50,
    } = req.query;

    if (!projectId) {
      return res.status(400).json({
        error: 'projectId query parameter is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Build filters
    const filters: any = {};
    if (status) filters.status = status;
    if (type) filters.type = type;
    if (assignedTo) filters.assignedTo = assignedTo;

    const tasks = await dataStore.getProjectTasks(projectId as string, filters);

    // Simple pagination
    const startIndex = (Number(page) - 1) * Number(limit);
    const endIndex = startIndex + Number(limit);
    const paginatedTasks = tasks.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: paginatedTasks,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: tasks.length,
        totalPages: Math.ceil(tasks.length / Number(limit)),
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting tasks:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/tasks/:id
 * Get specific task details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const task = await taskService.getTask(id);
    if (!task) {
      return res.status(404).json({
        error: 'Task not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Calculate quality score if task is completed
    let qualityScore = null;
    if (task.status === 'completed') {
      qualityScore = await taskService.assessTaskQuality(id);
    }

    res.json({
      success: true,
      data: {
        ...task,
        qualityScore,
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting task:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * PATCH /api/tasks/:id
 * Update task status, progress, or assignment
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, progress, agentId, output, error } = req.body;

    const task = await taskService.getTask(id);
    if (!task) {
      return res.status(404).json({
        error: 'Task not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Handle different update types
    if (agentId !== undefined) {
      if (agentId === null) {
        await taskService.unassignTask(id);
      } else {
        await taskService.assignTask(id, agentId);
      }
    }

    if (progress !== undefined) {
      await taskService.updateTaskProgress(id, progress, output);
    }

    if (status === 'failed' && error) {
      await taskService.markTaskFailed(id, error as TaskError, true);
    }

    // For other status updates, use direct database update
    if (status && status !== 'failed') {
      const validStatuses: TaskStatus[] = [
        'pending',
        'in_progress',
        'waiting_for_dependencies',
        'blocked',
        'completed',
        'failed',
        'cancelled',
      ];

      if (!validStatuses.includes(status as TaskStatus)) {
        return res.status(400).json({
          error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        });
      }

      await dataStore.updateTask(id, { status: status as TaskStatus });
    }

    // Get updated task
    const updatedTask = await taskService.getTask(id);

    res.json({
      success: true,
      data: updatedTask,
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/tasks/:id/assign
 * Assign task to an agent
 */
router.post('/:id/assign', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { agentId } = req.body;

    if (!agentId) {
      return res.status(400).json({
        error: 'agentId is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await taskService.assignTask(id, agentId);

    res.json({
      success: true,
      data: {
        taskId: id,
        agentId,
        status: 'assigned',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error assigning task:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/tasks/:id/unassign
 * Unassign task from current agent
 */
router.post('/:id/unassign', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await taskService.unassignTask(id);

    res.json({
      success: true,
      data: {
        taskId: id,
        status: 'unassigned',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error unassigning task:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/tasks/:id/progress
 * Update task progress
 */
router.post('/:id/progress', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { progress, output } = req.body;

    if (progress === undefined || progress < 0 || progress > 100) {
      return res.status(400).json({
        error: 'progress must be a number between 0 and 100',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await taskService.updateTaskProgress(id, progress, output);

    res.json({
      success: true,
      data: {
        taskId: id,
        progress,
        status: progress === 100 ? 'completed' : 'in_progress',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating task progress:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/tasks/:id/fail
 * Mark task as failed with error details
 */
router.post('/:id/fail', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { error, retry = true } = req.body;

    if (!error) {
      return res.status(400).json({
        error: 'error details are required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const taskError: TaskError = {
      code: error.code || 'TASK_FAILED',
      message: error.message || 'Task failed',
      details: error.details || {},
      timestamp: new Date(),
      recoverable: error.recoverable !== false, // Default to true
    };

    await taskService.markTaskFailed(id, taskError, retry);

    res.json({
      success: true,
      data: {
        taskId: id,
        status: 'failed',
        retry,
        error: taskError,
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error marking task as failed:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/tasks/:id/schedule
 * Schedule a task for future execution
 */
router.post('/:id/schedule', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { scheduledFor } = req.body;

    if (!scheduledFor) {
      return res.status(400).json({
        error: 'scheduledFor timestamp is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const scheduledDate = new Date(scheduledFor);
    if (isNaN(scheduledDate.getTime())) {
      return res.status(400).json({
        error: 'Invalid scheduledFor timestamp',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await taskService.scheduleTask(id, scheduledDate);

    res.json({
      success: true,
      data: {
        taskId: id,
        scheduledFor: scheduledDate.toISOString(),
        status: 'scheduled',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error scheduling task:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/tasks/:id/quality
 * Get task quality assessment
 */
router.get('/:id/quality', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const task = await taskService.getTask(id);
    if (!task) {
      return res.status(404).json({
        error: 'Task not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const qualityScore = await taskService.assessTaskQuality(id);

    res.json({
      success: true,
      data: {
        taskId: id,
        qualityScore,
        assessmentCriteria: {
          completion: task.status === 'completed',
          onTime:
            task.estimatedDuration && task.actualDuration
              ? task.actualDuration <= task.estimatedDuration
              : null,
          hasOutput: !!task.output,
          hasErrors: !!task.error,
        },
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting task quality:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

export { router as taskRoutes };
