// Workflow-specific types for the Orchestration Service

export interface Workflow {
  id: string;
  projectId: string;
  phase: WorkflowPhase;
  status: WorkflowStatus;
  currentStep: number;
  totalSteps: number;
  checkpoints: HumanCheckpoint[];
  configuration: WorkflowConfiguration;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export type WorkflowPhase =
  | 'requirements_analysis'
  | 'architecture_design'
  | 'development'
  | 'testing'
  | 'deployment'
  | 'maintenance';

export type WorkflowStatus =
  | 'draft'
  | 'in_progress'
  | 'waiting_for_approval'
  | 'approved'
  | 'rejected'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface HumanCheckpoint {
  id: string;
  workflowId: string;
  checkpointType: CheckpointType;
  status: CheckpointStatus;
  description: string;
  requiredApprovals: number;
  currentApprovals: number;
  approvers: CheckpointApprover[];
  createdAt: Date;
  dueAt?: Date;
  approvedAt?: Date;
}

export type CheckpointType =
  | 'architecture_review'
  | 'design_approval'
  | 'code_review'
  | 'deployment_approval'
  | 'release_approval'
  | 'major_decision';

export type CheckpointStatus =
  | 'pending'
  | 'in_review'
  | 'approved'
  | 'rejected'
  | 'expired';

export interface CheckpointApprover {
  userId: string;
  userName: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
  approvedAt?: Date;
}

export interface WorkflowConfiguration {
  autoProgressEnabled: boolean;
  requireHumanApproval: CheckpointType[];
  maxRetryAttempts: number;
  timeoutMinutes: number;
  notifications: NotificationSettings;
  quality_gates: QualityGate[];
}

export interface NotificationSettings {
  emailEnabled: boolean;
  slackEnabled: boolean;
  webhookEnabled: boolean;
  recipients: string[];
}

export interface QualityGate {
  phase: WorkflowPhase;
  criteria: QualityCriteria[];
  threshold: number; // 0-1 score required to pass
}

export interface QualityCriteria {
  name: string;
  description: string;
  weight: number; // 0-1 relative importance
  validator: string; // agent or service responsible for validation
}

export interface WorkflowDecision {
  id: string;
  workflowId: string;
  type: DecisionType;
  description: string;
  options: DecisionOption[];
  selectedOption?: string;
  reasoning: string;
  confidence: number; // 0-1 confidence score
  autoDecision: boolean;
  humanReviewRequired: boolean;
  createdAt: Date;
  decidedAt?: Date;
}

export type DecisionType =
  | 'technology_choice'
  | 'architecture_pattern'
  | 'deployment_strategy'
  | 'testing_approach'
  | 'risk_mitigation'
  | 'resource_allocation';

export interface DecisionOption {
  id: string;
  name: string;
  description: string;
  pros: string[];
  cons: string[];
  cost: number;
  risk: number;
  complexity: number;
}

export interface WorkflowEvent {
  id: string;
  workflowId: string;
  type: WorkflowEventType;
  description: string;
  data: Record<string, unknown>;
  triggeredBy: string; // agent or user ID
  timestamp: Date;
}

export type WorkflowEventType =
  | 'workflow_started'
  | 'phase_completed'
  | 'checkpoint_created'
  | 'checkpoint_approved'
  | 'checkpoint_rejected'
  | 'decision_made'
  | 'task_assigned'
  | 'task_completed'
  | 'error_occurred'
  | 'workflow_paused'
  | 'workflow_resumed'
  | 'workflow_completed';

export interface TaskAssignment {
  taskId: string;
  agentId: string;
  priority: number;
  estimatedDuration: number;
  dependencies: string[];
  context: Record<string, unknown>;
}

export interface WorkflowMetrics {
  workflowId: string;
  totalDuration: number;
  averageTaskDuration: number;
  successRate: number;
  bottlenecks: string[];
  efficiency: number;
  humanInterventions: number;
  qualityScore: number;
}
