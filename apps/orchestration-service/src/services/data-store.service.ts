import { Pool, PoolClient } from 'pg';
import {
  Project,
  OrchestrationTask,
  Agent,
  ProjectStatus,
  TaskStatus,
  TaskType,
  AgentStatus,
  AgentType,
  DomainEvent,
} from '@ultrathink/shared-types';
import {
  Workflow,
  HumanCheckpoint,
  WorkflowDecision,
  WorkflowPhase,
  WorkflowStatus,
  CheckpointType,
  CheckpointStatus,
} from '../types/workflow.types';

export class DataStoreService {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.DATABASE_SSL === 'true'
          ? { rejectUnauthorized: false }
          : false,
      max: parseInt(process.env.DATABASE_POOL_SIZE || '10'),
    });

    // Test connection on startup
    this.testConnection();
  }

  private async testConnection(): Promise<void> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      console.log('✅ Database connection established');
    } catch (error) {
      console.error('❌ Database connection failed:', error);
      throw error;
    }
  }

  // ====================
  // Project Operations
  // ====================

  async getProject(projectId: string): Promise<Project | null> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        `
        SELECT
          p.*,
          prd.title as prd_title,
          prd.description as prd_description,
          prd.content as prd_content
        FROM projects p
        LEFT JOIN project_requirement_documents prd ON p.prd_id = prd.id
        WHERE p.id = $1
      `,
        [projectId]
      );

      if (result.rows.length === 0) return null;

      const row = result.rows[0];
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        prdId: row.prd_id,
        status: row.status as ProjectStatus,
        requirements: row.requirements || [],
        techStack: row.tech_stack || {},
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        userId: row.user_id,
      };
    } finally {
      client.release();
    }
  }

  async updateProjectStatus(
    projectId: string,
    status: ProjectStatus
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(
        'UPDATE projects SET status = $1, updated_at = NOW() WHERE id = $2',
        [status, projectId]
      );
    } finally {
      client.release();
    }
  }

  // ====================
  // Workflow Operations
  // ====================

  async createWorkflow(
    workflow: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<string> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        `
        INSERT INTO workflows (project_id, phase, status, current_step, total_steps, checkpoints, configuration)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `,
        [
          workflow.projectId,
          workflow.phase,
          workflow.status,
          workflow.currentStep,
          workflow.totalSteps,
          JSON.stringify(workflow.checkpoints),
          JSON.stringify(workflow.configuration),
        ]
      );

      return result.rows[0].id;
    } finally {
      client.release();
    }
  }

  async getWorkflow(workflowId: string): Promise<Workflow | null> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        `
        SELECT * FROM workflows WHERE id = $1
      `,
        [workflowId]
      );

      if (result.rows.length === 0) return null;

      const row = result.rows[0];
      return {
        id: row.id,
        projectId: row.project_id,
        phase: row.phase as WorkflowPhase,
        status: row.status as WorkflowStatus,
        currentStep: row.current_step,
        totalSteps: row.total_steps,
        checkpoints: row.checkpoints || [],
        configuration: row.configuration || {},
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        startedAt: row.started_at,
        completedAt: row.completed_at,
      };
    } finally {
      client.release();
    }
  }

  async updateWorkflow(
    workflowId: string,
    updates: Partial<Workflow>
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      const setParts = [];
      const values = [];
      let paramIndex = 2;

      if (updates.status) {
        setParts.push(`status = $${paramIndex++}`);
        values.push(updates.status);
      }

      if (updates.currentStep !== undefined) {
        setParts.push(`current_step = $${paramIndex++}`);
        values.push(updates.currentStep);
      }

      if (updates.checkpoints) {
        setParts.push(`checkpoints = $${paramIndex++}`);
        values.push(JSON.stringify(updates.checkpoints));
      }

      if (updates.startedAt) {
        setParts.push(`started_at = $${paramIndex++}`);
        values.push(updates.startedAt);
      }

      if (updates.completedAt) {
        setParts.push(`completed_at = $${paramIndex++}`);
        values.push(updates.completedAt);
      }

      setParts.push('updated_at = NOW()');

      if (setParts.length > 0) {
        await client.query(
          `
          UPDATE workflows SET ${setParts.join(', ')} WHERE id = $1
        `,
          [workflowId, ...values]
        );
      }
    } finally {
      client.release();
    }
  }

  // ====================
  // Task Operations
  // ====================

  async createTask(
    task: Omit<OrchestrationTask, 'id' | 'createdAt'>
  ): Promise<string> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        `
        INSERT INTO orchestration_tasks
        (project_id, type, status, priority, assigned_to, dependencies, input, output,
         progress, estimated_duration, actual_duration, error)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id
      `,
        [
          task.projectId,
          task.type,
          task.status,
          task.priority,
          task.assignedTo,
          JSON.stringify(task.dependencies),
          JSON.stringify(task.input),
          task.output ? JSON.stringify(task.output) : null,
          task.progress,
          task.estimatedDuration,
          task.actualDuration,
          task.error ? JSON.stringify(task.error) : null,
        ]
      );

      return result.rows[0].id;
    } finally {
      client.release();
    }
  }

  async getTask(taskId: string): Promise<OrchestrationTask | null> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        `
        SELECT * FROM orchestration_tasks WHERE id = $1
      `,
        [taskId]
      );

      if (result.rows.length === 0) return null;

      const row = result.rows[0];
      return {
        id: row.id,
        projectId: row.project_id,
        type: row.type as TaskType,
        status: row.status as TaskStatus,
        priority: row.priority,
        assignedTo: row.assigned_to,
        dependencies: row.dependencies || [],
        input: row.input || {},
        output: row.output,
        progress: row.progress,
        estimatedDuration: row.estimated_duration,
        actualDuration: row.actual_duration,
        createdAt: row.created_at,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        error: row.error,
      };
    } finally {
      client.release();
    }
  }

  async getProjectTasks(
    projectId: string,
    filters?: {
      status?: TaskStatus;
      type?: TaskType;
      assignedTo?: string;
    }
  ): Promise<OrchestrationTask[]> {
    const client = await this.pool.connect();
    try {
      let query = 'SELECT * FROM orchestration_tasks WHERE project_id = $1';
      const params = [projectId];
      let paramIndex = 2;

      if (filters?.status) {
        query += ` AND status = $${paramIndex++}`;
        params.push(filters.status);
      }

      if (filters?.type) {
        query += ` AND type = $${paramIndex++}`;
        params.push(filters.type);
      }

      if (filters?.assignedTo) {
        query += ` AND assigned_to = $${paramIndex++}`;
        params.push(filters.assignedTo);
      }

      query += ' ORDER BY priority DESC, created_at ASC';

      const result = await client.query(query, params);

      return result.rows.map(row => ({
        id: row.id,
        projectId: row.project_id,
        type: row.type as TaskType,
        status: row.status as TaskStatus,
        priority: row.priority,
        assignedTo: row.assigned_to,
        dependencies: row.dependencies || [],
        input: row.input || {},
        output: row.output,
        progress: row.progress,
        estimatedDuration: row.estimated_duration,
        actualDuration: row.actual_duration,
        createdAt: row.created_at,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        error: row.error,
      }));
    } finally {
      client.release();
    }
  }

  async updateTask(
    taskId: string,
    updates: Partial<OrchestrationTask>
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      const setParts = [];
      const values = [];
      let paramIndex = 2;

      if (updates.status) {
        setParts.push(`status = $${paramIndex++}`);
        values.push(updates.status);
      }

      if (updates.progress !== undefined) {
        setParts.push(`progress = $${paramIndex++}`);
        values.push(updates.progress);
      }

      if (updates.assignedTo) {
        setParts.push(`assigned_to = $${paramIndex++}`);
        values.push(updates.assignedTo);
      }

      if (updates.output) {
        setParts.push(`output = $${paramIndex++}`);
        values.push(JSON.stringify(updates.output));
      }

      if (updates.startedAt) {
        setParts.push(`started_at = $${paramIndex++}`);
        values.push(updates.startedAt);
      }

      if (updates.completedAt) {
        setParts.push(`completed_at = $${paramIndex++}`);
        values.push(updates.completedAt);
      }

      if (updates.actualDuration) {
        setParts.push(`actual_duration = $${paramIndex++}`);
        values.push(updates.actualDuration);
      }

      if (updates.error) {
        setParts.push(`error = $${paramIndex++}`);
        values.push(JSON.stringify(updates.error));
      }

      if (setParts.length > 0) {
        await client.query(
          `
          UPDATE orchestration_tasks SET ${setParts.join(', ')} WHERE id = $1
        `,
          [taskId, ...values]
        );
      }
    } finally {
      client.release();
    }
  }

  // ====================
  // Agent Operations
  // ====================

  async getAgents(filters?: {
    type?: AgentType;
    status?: AgentStatus;
  }): Promise<Agent[]> {
    const client = await this.pool.connect();
    try {
      let query = 'SELECT * FROM agents';
      const params = [];
      const whereClauses = [];
      let paramIndex = 1;

      if (filters?.type) {
        whereClauses.push(`type = $${paramIndex++}`);
        params.push(filters.type);
      }

      if (filters?.status) {
        whereClauses.push(`status = $${paramIndex++}`);
        params.push(filters.status);
      }

      if (whereClauses.length > 0) {
        query += ` WHERE ${whereClauses.join(' AND ')}`;
      }

      query += ' ORDER BY name';

      const result = await client.query(query, params);

      return result.rows.map(row => ({
        id: row.id,
        name: row.name,
        type: row.type as AgentType,
        capabilities: row.capabilities || [],
        status: row.status as AgentStatus,
        currentTask: row.current_task,
        performance: row.performance || {
          tasksCompleted: 0,
          successRate: 1.0,
          averageQualityScore: 0,
          averageTaskDuration: 0,
          lastActive: new Date(),
        },
        configuration: row.configuration || {},
      }));
    } finally {
      client.release();
    }
  }

  async updateAgentStatus(
    agentId: string,
    status: AgentStatus,
    currentTask?: string
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `
        UPDATE agents
        SET status = $1, current_task = $2, updated_at = NOW()
        WHERE id = $3
      `,
        [status, currentTask, agentId]
      );
    } finally {
      client.release();
    }
  }

  // ====================
  // Checkpoint Operations
  // ====================

  async createCheckpoint(
    checkpoint: Omit<HumanCheckpoint, 'id' | 'createdAt'>
  ): Promise<string> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        `
        INSERT INTO approvals
        (workflow_id, checkpoint_type, status, description, required_approvals, current_approvals, approvers, due_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `,
        [
          checkpoint.workflowId,
          checkpoint.checkpointType,
          checkpoint.status,
          checkpoint.description,
          checkpoint.requiredApprovals,
          checkpoint.currentApprovals,
          JSON.stringify(checkpoint.approvers),
          checkpoint.dueAt,
        ]
      );

      return result.rows[0].id;
    } finally {
      client.release();
    }
  }

  async updateCheckpoint(
    checkpointId: string,
    updates: {
      status?: CheckpointStatus;
      currentApprovals?: number;
      approvers?: HumanCheckpoint['approvers'];
      approvedAt?: Date;
    }
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      const setParts = [];
      const values = [];
      let paramIndex = 2;

      if (updates.status) {
        setParts.push(`status = $${paramIndex++}`);
        values.push(updates.status);
      }

      if (updates.currentApprovals !== undefined) {
        setParts.push(`current_approvals = $${paramIndex++}`);
        values.push(updates.currentApprovals);
      }

      if (updates.approvers) {
        setParts.push(`approvers = $${paramIndex++}`);
        values.push(JSON.stringify(updates.approvers));
      }

      if (updates.approvedAt) {
        setParts.push(`approved_at = $${paramIndex++}`);
        values.push(updates.approvedAt);
      }

      if (setParts.length > 0) {
        await client.query(
          `
          UPDATE approvals SET ${setParts.join(', ')} WHERE id = $1
        `,
          [checkpointId, ...values]
        );
      }
    } finally {
      client.release();
    }
  }

  // ====================
  // Event Operations
  // ====================

  async createEvent(
    event: Omit<DomainEvent, 'id' | 'timestamp' | 'version'>
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `
        INSERT INTO domain_events (event_type, aggregate_id, aggregate_type, data, metadata)
        VALUES ($1, $2, $3, $4, $5)
      `,
        [
          event.type,
          event.aggregateId,
          event.aggregateType,
          JSON.stringify(event.data),
          JSON.stringify(event.metadata),
        ]
      );
    } finally {
      client.release();
    }
  }

  // ====================
  // Transaction Support
  // ====================

  async withTransaction<T>(
    operation: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await operation(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // ====================
  // Cleanup
  // ====================

  async close(): Promise<void> {
    await this.pool.end();
  }
}
