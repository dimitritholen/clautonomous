import {
  OrchestrationTask,
  TaskType,
  TaskStatus,
  TaskInput,
  TaskOutput,
  TaskError,
  Agent,
  AgentStatus,
} from '@ultrathink/shared-types';
import { DataStoreService } from './data-store.service';
import { EventService } from './event.service';

export class TaskService {
  constructor(
    private dataStore: DataStoreService,
    private eventService: EventService
  ) {}

  // ====================
  // Task Creation & Management
  // ====================

  async createTask(taskData: {
    projectId: string;
    type: TaskType;
    priority: number;
    dependencies: string[];
    input: TaskInput;
    estimatedDuration?: number;
  }): Promise<string> {
    const task: Omit<OrchestrationTask, 'id' | 'createdAt'> = {
      projectId: taskData.projectId,
      type: taskData.type,
      status: 'pending',
      priority: taskData.priority,
      dependencies: taskData.dependencies,
      input: taskData.input,
      progress: 0,
      estimatedDuration: taskData.estimatedDuration,
    };

    const taskId = await this.dataStore.createTask(task);

    // Emit task created event
    await this.eventService.emitTaskEvent(taskId, 'task_created', {
      projectId: taskData.projectId,
      type: taskData.type,
      priority: taskData.priority,
    });

    console.log(`Task created: ${taskId} (${taskData.type})`);
    return taskId;
  }

  async getTask(taskId: string): Promise<OrchestrationTask | null> {
    return await this.dataStore.getTask(taskId);
  }

  async getProjectTasks(
    projectId: string,
    filters?: {
      status?: TaskStatus;
      type?: TaskType;
      assignedTo?: string;
    }
  ): Promise<OrchestrationTask[]> {
    return await this.dataStore.getProjectTasks(projectId, filters);
  }

  // ====================
  // Task Assignment
  // ====================

  async assignTask(taskId: string, agentId: string): Promise<void> {
    const task = await this.dataStore.getTask(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    if (task.status !== 'pending') {
      throw new Error(`Task is not in pending status: ${task.status}`);
    }

    // Check if all dependencies are completed
    const dependenciesCompleted = await this.checkDependencies(
      task.dependencies
    );
    if (!dependenciesCompleted) {
      await this.dataStore.updateTask(taskId, {
        status: 'waiting_for_dependencies',
      });
      return;
    }

    // Assign task to agent
    await this.dataStore.updateTask(taskId, {
      assignedTo: agentId,
      status: 'in_progress',
      startedAt: new Date(),
    });

    // Update agent status
    await this.dataStore.updateAgentStatus(agentId, 'busy', taskId);

    // Emit task assigned event
    await this.eventService.emitTaskEvent(taskId, 'task_assigned', {
      agentId,
      projectId: task.projectId,
    });

    console.log(`Task ${taskId} assigned to agent ${agentId}`);
  }

  async unassignTask(taskId: string): Promise<void> {
    const task = await this.dataStore.getTask(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    if (task.assignedTo) {
      // Update agent status back to idle
      await this.dataStore.updateAgentStatus(task.assignedTo, 'idle');
    }

    // Update task status
    await this.dataStore.updateTask(taskId, {
      assignedTo: undefined,
      status: 'pending',
    });

    // Emit task unassigned event
    await this.eventService.emitTaskEvent(taskId, 'task_unassigned', {
      previousAgent: task.assignedTo,
      projectId: task.projectId,
    });

    console.log(`Task ${taskId} unassigned`);
  }

  // ====================
  // Task Progress Management
  // ====================

  async updateTaskProgress(
    taskId: string,
    progress: number,
    output?: TaskOutput
  ): Promise<void> {
    const task = await this.dataStore.getTask(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    const updates: Partial<OrchestrationTask> = { progress };

    if (output) {
      updates.output = output;
    }

    if (progress === 100) {
      updates.status = 'completed';
      updates.completedAt = new Date();

      // Calculate actual duration
      if (task.startedAt) {
        const durationMs = Date.now() - task.startedAt.getTime();
        updates.actualDuration = Math.round(durationMs / (1000 * 60)); // Convert to minutes
      }

      // Update agent status back to idle
      if (task.assignedTo) {
        await this.dataStore.updateAgentStatus(task.assignedTo, 'idle');
      }
    }

    await this.dataStore.updateTask(taskId, updates);

    // Emit progress update event
    await this.eventService.emitTaskEvent(taskId, 'task_progress_updated', {
      progress,
      status: updates.status || task.status,
      projectId: task.projectId,
      agentId: task.assignedTo,
    });

    if (progress === 100) {
      // Check if any dependent tasks can now be started
      await this.processDependentTasks(taskId);

      console.log(`Task ${taskId} completed`);
    }
  }

  async markTaskFailed(
    taskId: string,
    error: TaskError,
    retry: boolean = true
  ): Promise<void> {
    const task = await this.dataStore.getTask(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    await this.dataStore.updateTask(taskId, {
      status: 'failed',
      error,
      completedAt: new Date(),
    });

    // Update agent status back to idle
    if (task.assignedTo) {
      await this.dataStore.updateAgentStatus(task.assignedTo, 'idle');
    }

    // Emit task failed event
    await this.eventService.emitTaskEvent(taskId, 'task_failed', {
      error,
      retry,
      projectId: task.projectId,
      agentId: task.assignedTo,
    });

    if (retry && error.recoverable) {
      // Create a retry task
      await this.retryTask(taskId);
    }

    console.log(`Task ${taskId} failed:`, error.message);
  }

  // ====================
  // Task Dependencies
  // ====================

  private async checkDependencies(dependencies: string[]): Promise<boolean> {
    if (dependencies.length === 0) return true;

    for (const depId of dependencies) {
      const depTask = await this.dataStore.getTask(depId);
      if (!depTask || depTask.status !== 'completed') {
        return false;
      }
    }

    return true;
  }

  private async processDependentTasks(completedTaskId: string): Promise<void> {
    // Find tasks that depend on this completed task
    const project = await this.getTaskProject(completedTaskId);
    if (!project) return;

    const allTasks = await this.dataStore.getProjectTasks(project.id);
    const dependentTasks = allTasks.filter(
      task =>
        task.dependencies.includes(completedTaskId) &&
        task.status === 'waiting_for_dependencies'
    );

    for (const task of dependentTasks) {
      const dependenciesCompleted = await this.checkDependencies(
        task.dependencies
      );
      if (dependenciesCompleted) {
        await this.dataStore.updateTask(task.id, {
          status: 'pending',
        });

        // Emit task ready event
        await this.eventService.emitTaskEvent(task.id, 'task_ready', {
          projectId: task.projectId,
        });

        console.log(`Task ${task.id} is now ready (dependencies completed)`);
      }
    }
  }

  // ====================
  // Task Retry Logic
  // ====================

  private async retryTask(failedTaskId: string): Promise<void> {
    const originalTask = await this.dataStore.getTask(failedTaskId);
    if (!originalTask) return;

    // Create a new task as a retry
    const retryTaskId = await this.createTask({
      projectId: originalTask.projectId,
      type: originalTask.type,
      priority: originalTask.priority + 1, // Higher priority for retries
      dependencies: originalTask.dependencies,
      input: {
        ...originalTask.input,
        context: {
          ...originalTask.input.context,
          isRetry: true,
          originalTaskId: failedTaskId,
        },
      },
      estimatedDuration: originalTask.estimatedDuration,
    });

    console.log(
      `Created retry task ${retryTaskId} for failed task ${failedTaskId}`
    );
  }

  // ====================
  // Task Scheduling
  // ====================

  async scheduleTask(taskId: string, scheduledFor: Date): Promise<void> {
    // For MVP, we'll just update the task with scheduled metadata
    const task = await this.dataStore.getTask(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    await this.dataStore.updateTask(taskId, {
      input: {
        ...task.input,
        context: {
          ...task.input.context,
          scheduledFor: scheduledFor.toISOString(),
        },
      },
    });

    await this.eventService.emitTaskEvent(taskId, 'task_scheduled', {
      scheduledFor: scheduledFor.toISOString(),
      projectId: task.projectId,
    });
  }

  // ====================
  // Task Quality Assessment
  // ====================

  async assessTaskQuality(taskId: string): Promise<number> {
    const task = await this.dataStore.getTask(taskId);
    if (!task || !task.output) {
      return 0;
    }

    // Simple quality assessment based on task completion and output
    let quality = 0.5; // Base quality

    // Check if task was completed on time
    if (task.estimatedDuration && task.actualDuration) {
      if (task.actualDuration <= task.estimatedDuration) {
        quality += 0.2; // Bonus for on-time completion
      } else if (task.actualDuration > task.estimatedDuration * 2) {
        quality -= 0.1; // Penalty for significant delays
      }
    }

    // Check if output has quality score
    if (task.output.quality_score) {
      quality = Math.max(quality, task.output.quality_score);
    }

    // Check if task had any errors
    if (task.error) {
      quality -= 0.2;
    }

    return Math.max(0, Math.min(1, quality)); // Clamp between 0 and 1
  }

  // ====================
  // Utility Methods
  // ====================

  private async getTaskProject(taskId: string): Promise<{ id: string } | null> {
    const task = await this.dataStore.getTask(taskId);
    return task ? { id: task.projectId } : null;
  }

  async getTaskStats(projectId: string): Promise<{
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    failed: number;
    blocked: number;
  }> {
    const tasks = await this.dataStore.getProjectTasks(projectId);

    return {
      total: tasks.length,
      pending: tasks.filter(t => t.status === 'pending').length,
      inProgress: tasks.filter(t => t.status === 'in_progress').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      failed: tasks.filter(t => t.status === 'failed').length,
      blocked: tasks.filter(
        t => t.status === 'waiting_for_dependencies' || t.status === 'blocked'
      ).length,
    };
  }
}
