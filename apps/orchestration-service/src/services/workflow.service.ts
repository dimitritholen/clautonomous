import {
  OrchestrationTask,
  TaskType,
  TaskStatus,
  TaskInput,
  ProjectStatus,
  Agent,
  AgentStatus,
  DomainEvent,
} from '@ultrathink/shared-types';
import {
  Workflow,
  WorkflowPhase,
  WorkflowStatus,
  HumanCheckpoint,
  CheckpointType,
  CheckpointStatus,
  WorkflowDecision,
  DecisionType,
  WorkflowConfiguration,
  TaskAssignment,
  QualityGate,
} from '../types/workflow.types';
import { DataStoreService } from './data-store.service';
import { EventService } from './event.service';

export class WorkflowService {
  constructor(
    private dataStore: DataStoreService,
    private eventService: EventService
  ) {}

  // ====================
  // Workflow Creation & Management
  // ====================

  async createProjectWorkflow(
    projectId: string,
    userId: string
  ): Promise<string> {
    console.log(`Creating workflow for project ${projectId}`);

    const project = await this.dataStore.getProject(projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    // Create default workflow configuration
    const configuration: WorkflowConfiguration = {
      autoProgressEnabled: true,
      requireHumanApproval: [
        'architecture_review',
        'deployment_approval',
        'major_decision',
      ],
      maxRetryAttempts: 3,
      timeoutMinutes: 240, // 4 hours per phase
      notifications: {
        emailEnabled: true,
        slackEnabled: false,
        webhookEnabled: true,
        recipients: [userId],
      },
      quality_gates: this.getDefaultQualityGates(),
    };

    // Create workflow
    const workflowId = await this.dataStore.createWorkflow({
      projectId,
      phase: 'requirements_analysis',
      status: 'draft',
      currentStep: 0,
      totalSteps: this.calculateTotalSteps(project.requirements.length),
      checkpoints: [],
      configuration,
    });

    // Emit workflow created event
    await this.eventService.emit({
      type: 'workflow_created',
      aggregateId: workflowId,
      aggregateType: 'workflow',
      data: { projectId, userId },
      metadata: { source: 'orchestration-service', userId },
    });

    return workflowId;
  }

  async startWorkflow(workflowId: string, userId: string): Promise<void> {
    console.log(`Starting workflow ${workflowId}`);

    const workflow = await this.dataStore.getWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    if (workflow.status !== 'draft') {
      throw new Error(`Workflow is not in draft status: ${workflow.status}`);
    }

    // Update workflow status
    await this.dataStore.updateWorkflow(workflowId, {
      status: 'in_progress',
      startedAt: new Date(),
    });

    // Start the first phase
    await this.startPhase(workflowId, 'requirements_analysis');

    // Emit workflow started event
    await this.eventService.emit({
      type: 'workflow_started',
      aggregateId: workflowId,
      aggregateType: 'workflow',
      data: { phase: 'requirements_analysis' },
      metadata: { source: 'orchestration-service', userId },
    });
  }

  // ====================
  // Phase Management
  // ====================

  private async startPhase(
    workflowId: string,
    phase: WorkflowPhase
  ): Promise<void> {
    console.log(`Starting phase ${phase} for workflow ${workflowId}`);

    const workflow = await this.dataStore.getWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const project = await this.dataStore.getProject(workflow.projectId);
    if (!project) {
      throw new Error(`Project not found: ${workflow.projectId}`);
    }

    // Update workflow phase
    await this.dataStore.updateWorkflow(workflowId, { phase });

    // Create tasks for this phase
    const tasks = await this.createPhaseTasks(workflowId, phase, project);

    // Check if human approval is required
    if (this.requiresHumanCheckpoint(phase, workflow.configuration)) {
      await this.createHumanCheckpoint(workflowId, phase);
    }

    // Assign tasks to agents
    await this.assignTasksToAgents(tasks);

    // Emit phase started event
    await this.eventService.emit({
      type: 'phase_started',
      aggregateId: workflowId,
      aggregateType: 'workflow',
      data: { phase, tasksCreated: tasks.length },
      metadata: { source: 'orchestration-service' },
    });
  }

  private async createPhaseTasks(
    workflowId: string,
    phase: WorkflowPhase,
    project: any
  ): Promise<string[]> {
    const taskIds: string[] = [];

    switch (phase) {
      case 'requirements_analysis':
        taskIds.push(
          await this.createTask({
            projectId: project.id,
            type: 'requirement_analysis',
            status: 'pending',
            priority: 10,
            dependencies: [],
            input: {
              type: 'prd_analysis',
              data: { prdId: project.prdId },
              context: { phase: 'requirements_analysis' },
            },
            progress: 0,
            estimatedDuration: 60,
          })
        );
        break;

      case 'architecture_design':
        taskIds.push(
          await this.createTask({
            projectId: project.id,
            type: 'architecture_design',
            status: 'pending',
            priority: 9,
            dependencies: [],
            input: {
              type: 'design_architecture',
              data: { requirements: project.requirements },
              context: { phase: 'architecture_design' },
            },
            progress: 0,
            estimatedDuration: 120,
          })
        );
        break;

      case 'development':
        // Create multiple development tasks based on requirements
        const frontendTaskId = await this.createTask({
          projectId: project.id,
          type: 'code_generation',
          status: 'pending',
          priority: 8,
          dependencies: [],
          input: {
            type: 'frontend_development',
            data: { techStack: project.techStack.frontend },
            context: { phase: 'development', component: 'frontend' },
          },
          progress: 0,
          estimatedDuration: 180,
        });

        const backendTaskId = await this.createTask({
          projectId: project.id,
          type: 'code_generation',
          status: 'pending',
          priority: 8,
          dependencies: [],
          input: {
            type: 'backend_development',
            data: { techStack: project.techStack.backend },
            context: { phase: 'development', component: 'backend' },
          },
          progress: 0,
          estimatedDuration: 180,
        });

        taskIds.push(frontendTaskId, backendTaskId);
        break;

      case 'testing':
        taskIds.push(
          await this.createTask({
            projectId: project.id,
            type: 'testing',
            status: 'pending',
            priority: 7,
            dependencies: [],
            input: {
              type: 'automated_testing',
              data: { testSuite: 'comprehensive' },
              context: { phase: 'testing' },
            },
            progress: 0,
            estimatedDuration: 90,
          })
        );
        break;

      case 'deployment':
        taskIds.push(
          await this.createTask({
            projectId: project.id,
            type: 'deployment',
            status: 'pending',
            priority: 6,
            dependencies: [],
            input: {
              type: 'deploy_application',
              data: { environment: 'staging' },
              context: { phase: 'deployment' },
            },
            progress: 0,
            estimatedDuration: 60,
          })
        );
        break;
    }

    return taskIds;
  }

  private async createTask(
    taskData: Omit<OrchestrationTask, 'id' | 'createdAt'>
  ): Promise<string> {
    return await this.dataStore.createTask(taskData);
  }

  // ====================
  // Task Management
  // ====================

  async assignTasksToAgents(taskIds: string[]): Promise<void> {
    const availableAgents = await this.dataStore.getAgents({ status: 'idle' });

    for (const taskId of taskIds) {
      const task = await this.dataStore.getTask(taskId);
      if (!task) continue;

      const suitableAgent = this.findSuitableAgent(task, availableAgents);
      if (suitableAgent) {
        await this.assignTaskToAgent(taskId, suitableAgent.id);
      }
    }
  }

  private findSuitableAgent(
    task: OrchestrationTask,
    agents: Agent[]
  ): Agent | null {
    // Simple assignment logic based on task type and agent capabilities
    const taskTypeMapping: Record<TaskType, string[]> = {
      requirement_analysis: ['text_analysis', 'requirement_extraction'],
      architecture_design: ['system_design', 'architecture_planning'],
      code_generation: ['react', 'typescript', 'nodejs', 'express'],
      testing: ['testing', 'qa'],
      deployment: ['devops', 'deployment'],
      review: ['code_review', 'validation'],
      human_checkpoint: [],
    };

    const requiredCapabilities = taskTypeMapping[task.type] || [];

    return (
      agents.find(agent => {
        const hasCapabilities = requiredCapabilities.some(capability =>
          agent.capabilities.includes(capability)
        );
        return hasCapabilities || agent.type === 'orchestrator';
      }) || null
    );
  }

  async assignTaskToAgent(taskId: string, agentId: string): Promise<void> {
    await this.dataStore.updateTask(taskId, {
      assignedTo: agentId,
      status: 'pending',
    });

    await this.dataStore.updateAgentStatus(agentId, 'busy', taskId);

    // Emit task assigned event
    await this.eventService.emit({
      type: 'task_assigned',
      aggregateId: taskId,
      aggregateType: 'task',
      data: { agentId },
      metadata: { source: 'orchestration-service' },
    });
  }

  async updateTaskProgress(
    taskId: string,
    progress: number,
    output?: any
  ): Promise<void> {
    const updates: Partial<OrchestrationTask> = { progress };

    if (progress === 100) {
      updates.status = 'completed';
      updates.completedAt = new Date();
      updates.output = output;
    }

    await this.dataStore.updateTask(taskId, updates);

    // Check if phase is complete
    const task = await this.dataStore.getTask(taskId);
    if (task && task.status === 'completed') {
      await this.checkPhaseCompletion(task.projectId);
    }
  }

  // ====================
  // Human Checkpoint Management
  // ====================

  private requiresHumanCheckpoint(
    phase: WorkflowPhase,
    configuration: WorkflowConfiguration
  ): boolean {
    const phaseCheckpointMapping: Record<WorkflowPhase, CheckpointType> = {
      requirements_analysis: 'architecture_review',
      architecture_design: 'architecture_review',
      development: 'code_review',
      testing: 'deployment_approval',
      deployment: 'deployment_approval',
      maintenance: 'major_decision',
    };

    const checkpointType = phaseCheckpointMapping[phase];
    return configuration.requireHumanApproval.includes(checkpointType);
  }

  private async createHumanCheckpoint(
    workflowId: string,
    phase: WorkflowPhase
  ): Promise<string> {
    const workflow = await this.dataStore.getWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const checkpointType = this.getCheckpointTypeForPhase(phase);
    const checkpoint: Omit<HumanCheckpoint, 'id' | 'createdAt'> = {
      workflowId,
      checkpointType,
      status: 'pending',
      description: `Review and approve ${phase} phase completion`,
      requiredApprovals: 1,
      currentApprovals: 0,
      approvers: [],
    };

    const checkpointId = await this.dataStore.createCheckpoint(checkpoint);

    // Emit checkpoint created event
    await this.eventService.emit({
      type: 'checkpoint_created',
      aggregateId: workflowId,
      aggregateType: 'workflow',
      data: { checkpointId, phase, checkpointType },
      metadata: { source: 'orchestration-service' },
    });

    return checkpointId;
  }

  private getCheckpointTypeForPhase(phase: WorkflowPhase): CheckpointType {
    const mapping: Record<WorkflowPhase, CheckpointType> = {
      requirements_analysis: 'architecture_review',
      architecture_design: 'design_approval',
      development: 'code_review',
      testing: 'deployment_approval',
      deployment: 'release_approval',
      maintenance: 'major_decision',
    };
    return mapping[phase];
  }

  async approveCheckpoint(
    checkpointId: string,
    userId: string,
    notes?: string
  ): Promise<void> {
    // Update checkpoint with approval
    await this.dataStore.updateCheckpoint(checkpointId, {
      status: 'approved',
      currentApprovals: 1,
      approvedAt: new Date(),
    });

    // Emit checkpoint approved event
    await this.eventService.emit({
      type: 'checkpoint_approved',
      aggregateId: checkpointId,
      aggregateType: 'checkpoint',
      data: { userId, notes },
      metadata: { source: 'orchestration-service', userId },
    });
  }

  // ====================
  // Autonomous Decision Making
  // ====================

  async makeAutonomousDecision(
    workflowId: string,
    decisionType: DecisionType,
    context: Record<string, any>
  ): Promise<WorkflowDecision> {
    console.log(
      `Making autonomous decision for workflow ${workflowId}: ${decisionType}`
    );

    // Simple decision-making logic (in real implementation, this would use AI)
    const decision: WorkflowDecision = {
      id: `decision_${Date.now()}`,
      workflowId,
      type: decisionType,
      description: `Autonomous decision for ${decisionType}`,
      options: [],
      reasoning: 'Based on best practices and project requirements',
      confidence: 0.8,
      autoDecision: true,
      humanReviewRequired: false,
      createdAt: new Date(),
      decidedAt: new Date(),
    };

    switch (decisionType) {
      case 'technology_choice':
        decision.selectedOption = 'react_typescript';
        decision.reasoning =
          'React with TypeScript provides type safety and component reusability';
        break;

      case 'architecture_pattern':
        decision.selectedOption = 'microservices';
        decision.reasoning =
          'Microservices architecture enables scalability and maintainability';
        break;

      case 'deployment_strategy':
        decision.selectedOption = 'containerized_staging';
        decision.reasoning =
          'Containerized deployment ensures consistency across environments';
        break;

      default:
        decision.humanReviewRequired = true;
        decision.confidence = 0.3;
    }

    // Log decision for transparency
    console.log('Autonomous decision made:', {
      type: decisionType,
      selected: decision.selectedOption,
      reasoning: decision.reasoning,
      confidence: decision.confidence,
    });

    // Emit decision made event
    await this.eventService.emit({
      type: 'decision_made',
      aggregateId: workflowId,
      aggregateType: 'workflow',
      data: {
        decisionId: decision.id,
        type: decision.type,
        selectedOption: decision.selectedOption,
        reasoning: decision.reasoning,
        confidence: decision.confidence,
        autoDecision: decision.autoDecision,
      },
      metadata: { source: 'orchestration-service' },
    });

    return decision;
  }

  // ====================
  // Progress Monitoring
  // ====================

  private async checkPhaseCompletion(projectId: string): Promise<void> {
    const pendingTasks = await this.dataStore.getProjectTasks(projectId, {
      status: 'pending',
    });

    const inProgressTasks = await this.dataStore.getProjectTasks(projectId, {
      status: 'in_progress',
    });

    if (pendingTasks.length === 0 && inProgressTasks.length === 0) {
      // Phase completed, move to next phase
      // This would trigger the next phase logic
      console.log(`All tasks completed for project ${projectId}`);
    }
  }

  // ====================
  // Utility Methods
  // ====================

  private calculateTotalSteps(requirementsCount: number): number {
    // Base steps for each phase + dynamic steps based on requirements
    return 5 + Math.ceil(requirementsCount / 3);
  }

  private getDefaultQualityGates(): QualityGate[] {
    return [
      {
        phase: 'requirements_analysis',
        criteria: [
          {
            name: 'completeness',
            description: 'All requirements identified and documented',
            weight: 0.5,
            validator: 'requirements_analyst',
          },
          {
            name: 'clarity',
            description: 'Requirements are clear and unambiguous',
            weight: 0.3,
            validator: 'requirements_analyst',
          },
          {
            name: 'feasibility',
            description: 'Requirements are technically feasible',
            weight: 0.2,
            validator: 'architect',
          },
        ],
        threshold: 0.8,
      },
      {
        phase: 'development',
        criteria: [
          {
            name: 'code_quality',
            description: 'Code follows best practices and standards',
            weight: 0.4,
            validator: 'backend_developer',
          },
          {
            name: 'test_coverage',
            description: 'Adequate test coverage achieved',
            weight: 0.3,
            validator: 'qa_engineer',
          },
          {
            name: 'documentation',
            description: 'Code is properly documented',
            weight: 0.3,
            validator: 'backend_developer',
          },
        ],
        threshold: 0.85,
      },
    ];
  }
}
