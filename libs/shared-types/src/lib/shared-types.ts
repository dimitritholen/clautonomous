// Core Domain Types for Ultrathink Platform

// ====================
// PRD and Project Types
// ====================

export interface ProjectRequirementDocument {
  id: string;
  title: string;
  description: string;
  content: string;
  format: 'text' | 'markdown' | 'pdf' | 'audio_transcript';
  metadata: Record<string, unknown>;
  uploadedAt: Date;
  processedAt?: Date;
  userId: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  prdId: string;
  status: ProjectStatus;
  requirements: ExtractedRequirement[];
  techStack: TechStack;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

export type ProjectStatus =
  | 'created'
  | 'analyzing_requirements'
  | 'planning'
  | 'in_development'
  | 'testing'
  | 'deployment'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ExtractedRequirement {
  id: string;
  type: 'functional' | 'non_functional' | 'technical' | 'business';
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0-1 score
  dependencies: string[];
  tags: string[];
}

export interface TechStack {
  frontend: string[];
  backend: string[];
  database: string[];
  infrastructure: string[];
  testing: string[];
}

// ====================
// Orchestration Types
// ====================

export interface OrchestrationTask {
  id: string;
  projectId: string;
  type: TaskType;
  status: TaskStatus;
  priority: number;
  assignedTo?: string; // Agent ID
  dependencies: string[];
  input: TaskInput;
  output?: TaskOutput;
  progress: number; // 0-100
  estimatedDuration?: number; // minutes
  actualDuration?: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: TaskError;
}

export type TaskType =
  | 'requirement_analysis'
  | 'architecture_design'
  | 'code_generation'
  | 'testing'
  | 'deployment'
  | 'review'
  | 'human_checkpoint';

export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'waiting_for_dependencies'
  | 'blocked'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface TaskInput {
  type: string;
  data: Record<string, unknown>;
  context?: Record<string, unknown>;
}

export interface TaskOutput {
  type: string;
  data: Record<string, unknown>;
  artifacts?: Artifact[];
  quality_score?: number;
}

export interface TaskError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: Date;
  recoverable: boolean;
}

// ====================
// Agent Types
// ====================

export interface Agent {
  id: string;
  name: string;
  type: AgentType;
  capabilities: string[];
  status: AgentStatus;
  currentTask?: string;
  performance: AgentPerformance;
  configuration: Record<string, unknown>;
}

export type AgentType =
  | 'orchestrator'
  | 'requirements_analyst'
  | 'architect'
  | 'frontend_developer'
  | 'backend_developer'
  | 'database_engineer'
  | 'qa_engineer'
  | 'devops_engineer'
  | 'ui_designer';

export type AgentStatus =
  | 'idle'
  | 'busy'
  | 'error'
  | 'maintenance';

export interface AgentPerformance {
  tasksCompleted: number;
  successRate: number;
  averageQualityScore: number;
  averageTaskDuration: number;
  lastActive: Date;
}

// ====================
// Development Artifacts
// ====================

export interface Artifact {
  id: string;
  projectId: string;
  taskId: string;
  type: ArtifactType;
  name: string;
  path: string;
  content?: string;
  metadata: Record<string, unknown>;
  version: string;
  createdAt: Date;
  createdBy: string; // Agent ID
}

export type ArtifactType =
  | 'source_code'
  | 'test_file'
  | 'configuration'
  | 'documentation'
  | 'schema'
  | 'deployment_manifest'
  | 'design_asset';

// ====================
// Event Bus Types
// ====================

export interface DomainEvent {
  id: string;
  type: string;
  aggregateId: string;
  aggregateType: string;
  data: Record<string, unknown>;
  metadata: EventMetadata;
  timestamp: Date;
  version: number;
}

export interface EventMetadata {
  source: string;
  userId?: string;
  correlationId?: string;
  causationId?: string;
  traceId?: string;
}

// ====================
// Monitoring Types
// ====================

export interface ProgressMetrics {
  projectId: string;
  overallProgress: number; // 0-100
  taskBreakdown: TaskBreakdown[];
  estimatedCompletion: Date;
  qualityScore: number;
  lastUpdated: Date;
}

export interface TaskBreakdown {
  type: TaskType;
  completed: number;
  total: number;
  inProgress: number;
  blocked: number;
}

export interface PerformanceMetrics {
  timestamp: Date;
  cpu: number;
  memory: number;
  activeConnections: number;
  requestsPerSecond: number;
  errorRate: number;
  responseTime: number;
}

// ====================
// Authentication Types
// ====================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  preferences: UserPreferences;
  createdAt: Date;
  lastLoginAt?: Date;
}

export type UserRole = 'admin' | 'user' | 'viewer';

export interface UserPreferences {
  notifications: boolean;
  theme: 'light' | 'dark';
  dashboardLayout: string;
}

export interface AuthToken {
  userId: string;
  token: string;
  expiresAt: Date;
  scope: string[];
}

// ====================
// Chat Interface Types
// ====================

export interface ChatMessage {
  id: string;
  projectId: string;
  type: 'user' | 'system' | 'agent';
  content: string;
  metadata?: Record<string, unknown>;
  timestamp: Date;
  authorId: string;
}

export interface ChatContext {
  projectId: string;
  currentTask?: string;
  activeAgents: string[];
  history: ChatMessage[];
}

// ====================
// API Response Types
// ====================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  metadata?: {
    requestId: string;
    timestamp: Date;
    version: string;
  };
}

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ====================
// Configuration Types
// ====================

export interface ServiceConfig {
  name: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  database: DatabaseConfig;
  redis: RedisConfig;
  messageQueue: MessageQueueConfig;
  auth: AuthConfig;
  logging: LoggingConfig;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  ssl: boolean;
  poolSize: number;
}

export interface RedisConfig {
  host: string;
  port: number;
  database: number;
  keyPrefix: string;
}

export interface MessageQueueConfig {
  provider: 'redis' | 'kafka' | 'rabbitmq';
  connectionString: string;
  topics: string[];
}

export interface AuthConfig {
  jwtSecret: string;
  jwtExpirationTime: string;
  refreshTokenExpirationTime: string;
}

export interface LoggingConfig {
  level: 'debug' | 'info' | 'warn' | 'error';
  format: 'json' | 'text';
  outputs: ('console' | 'file' | 'elasticsearch')[];
}