import { Router, Request, Response } from 'express';
import { WorkflowService } from '../services/workflow.service';
import { TaskService } from '../services/task.service';
import { DataStoreService } from '../services/data-store.service';
import { EventService } from '../services/event.service';
import { ProjectStatus, TaskStatus, TaskType } from '@ultrathink/shared-types';

const router = Router();

// Initialize services
const dataStore = new DataStoreService();
const eventService = new EventService(dataStore);
const workflowService = new WorkflowService(dataStore, eventService);
const taskService = new TaskService(dataStore, eventService);

// ====================
// Project Orchestration
// ====================

/**
 * POST /api/projects
 * Create a new project from PRD analysis
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { prdId, userId, name, description } = req.body;

    if (!prdId || !userId) {
      return res.status(400).json({
        error: 'prdId and userId are required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // In a real implementation, this would create the project in the database
    // For MVP, we'll simulate project creation and return a mock project ID
    const projectId = `project_${Date.now()}`;

    // Create workflow for the project
    const workflowId = await workflowService.createProjectWorkflow(
      projectId,
      userId
    );

    // Emit project created event
    await eventService.emitProjectEvent(projectId, 'project_created', {
      prdId,
      userId,
      workflowId,
      name: name || 'Untitled Project',
      description: description || 'Auto-generated from PRD',
    });

    res.status(201).json({
      success: true,
      data: {
        projectId,
        workflowId,
        status: 'created',
        name: name || 'Untitled Project',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/projects/:id
 * Get project status and details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const project = await dataStore.getProject(id);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Get project tasks
    const tasks = await dataStore.getProjectTasks(id);
    const taskStats = await taskService.getTaskStats(id);

    // Calculate overall progress
    const progress =
      taskStats.total > 0
        ? Math.round((taskStats.completed / taskStats.total) * 100)
        : 0;

    res.json({
      success: true,
      data: {
        project,
        progress,
        taskStats,
        timeline: {
          createdAt: project.createdAt,
          updatedAt: project.updatedAt,
          estimatedCompletion: null, // Would be calculated based on tasks
        },
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting project:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/projects/:id/workflows
 * Start a new workflow for a project
 */
router.post('/:id/workflows', async (req: Request, res: Response) => {
  try {
    const { id: projectId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        error: 'userId is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Check if project exists
    const project = await dataStore.getProject(projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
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
 * PATCH /api/projects/:id
 * Update project status
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        error: 'status is required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    // Validate status
    const validStatuses: ProjectStatus[] = [
      'created',
      'analyzing_requirements',
      'planning',
      'in_development',
      'testing',
      'deployment',
      'completed',
      'failed',
      'cancelled',
    ];

    if (!validStatuses.includes(status as ProjectStatus)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    await dataStore.updateProjectStatus(id, status as ProjectStatus);

    // Emit project status updated event
    await eventService.emitProjectEvent(id, 'project_status_updated', {
      newStatus: status,
      updatedAt: new Date().toISOString(),
    });

    res.json({
      success: true,
      data: {
        projectId: id,
        status,
        updatedAt: new Date().toISOString(),
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/projects/:id/tasks
 * Get all tasks for a project
 */
router.get('/:id/tasks', async (req: Request, res: Response) => {
  try {
    const { id: projectId } = req.params;
    const { status, type, assignedTo, page = 1, limit = 50 } = req.query;

    // Build filters
    const filters: {
      status?: TaskStatus;
      type?: TaskType;
      assignedTo?: string;
    } = {};

    if (status) filters.status = status as TaskStatus;
    if (type) filters.type = type as TaskType;
    if (assignedTo) filters.assignedTo = assignedTo as string;

    const tasks = await dataStore.getProjectTasks(projectId, filters);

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
    console.error('Error getting project tasks:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/projects/:id/tasks
 * Create a new task for a project
 */
router.post('/:id/tasks', async (req: Request, res: Response) => {
  try {
    const { id: projectId } = req.params;
    const {
      type,
      priority = 5,
      dependencies = [],
      input,
      estimatedDuration,
    } = req.body;

    if (!type || !input) {
      return res.status(400).json({
        error: 'type and input are required',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const taskId = await taskService.createTask({
      projectId,
      type,
      priority,
      dependencies,
      input,
      estimatedDuration,
    });

    res.status(201).json({
      success: true,
      data: {
        taskId,
        projectId,
        type,
        status: 'pending',
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/projects/:id/status
 * Get comprehensive project status including workflows and tasks
 */
router.get('/:id/status', async (req: Request, res: Response) => {
  try {
    const { id: projectId } = req.params;

    const project = await dataStore.getProject(projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const taskStats = await taskService.getTaskStats(projectId);
    const tasks = await dataStore.getProjectTasks(projectId);

    // Calculate progress and metrics
    const progress =
      taskStats.total > 0
        ? Math.round((taskStats.completed / taskStats.total) * 100)
        : 0;

    const activeAgents = [
      ...new Set(
        tasks
          .filter(t => t.status === 'in_progress' && t.assignedTo)
          .map(t => t.assignedTo)
      ),
    ];

    res.json({
      success: true,
      data: {
        projectId,
        status: project.status,
        progress,
        taskStats,
        metrics: {
          totalTasks: taskStats.total,
          activeAgents: activeAgents.length,
          averageTaskDuration:
            tasks
              .filter(t => t.actualDuration)
              .reduce((acc, t) => acc + (t.actualDuration || 0), 0) /
            Math.max(1, tasks.filter(t => t.actualDuration).length),
          successRate:
            taskStats.total > 0
              ? Math.round(
                  (taskStats.completed /
                    (taskStats.completed + taskStats.failed)) *
                    100
                )
              : 100,
        },
        timeline: {
          createdAt: project.createdAt,
          updatedAt: project.updatedAt,
          lastActivity:
            tasks.length > 0
              ? Math.max(...tasks.map(t => new Date(t.createdAt).getTime()))
              : new Date(project.updatedAt).getTime(),
        },
      },
      metadata: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting project status:', error);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
});

export { router as projectRoutes };
