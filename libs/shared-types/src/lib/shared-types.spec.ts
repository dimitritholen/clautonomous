import {
  Project,
  ProjectStatus,
  OrchestrationTask,
  TaskStatus,
  Agent,
  AgentType,
  ApiResponse,
  User,
  ChatMessage
} from './shared-types';

describe('SharedTypes', () => {
  describe('Project types', () => {
    it('should create a valid Project object', () => {
      const project: Project = {
        id: 'test-id',
        name: 'Test Project',
        description: 'A test project',
        prdId: 'prd-id',
        status: 'created',
        requirements: [],
        techStack: {
          frontend: ['React'],
          backend: ['Node.js'],
          database: ['PostgreSQL'],
          infrastructure: ['Docker'],
          testing: ['Jest']
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        userId: 'user-id'
      };

      expect(project.id).toBe('test-id');
      expect(project.name).toBe('Test Project');
      expect(project.status).toBe('created');
    });

    it('should accept valid ProjectStatus values', () => {
      const validStatuses: ProjectStatus[] = [
        'created',
        'analyzing_requirements',
        'planning',
        'in_development',
        'testing',
        'deployment',
        'completed',
        'failed',
        'cancelled'
      ];

      validStatuses.forEach(status => {
        expect(typeof status).toBe('string');
      });
    });
  });

  describe('Task types', () => {
    it('should create a valid OrchestrationTask object', () => {
      const task: OrchestrationTask = {
        id: 'task-id',
        projectId: 'project-id',
        type: 'requirement_analysis',
        status: 'pending',
        priority: 1,
        dependencies: [],
        input: { type: 'test', data: {} },
        progress: 0,
        createdAt: new Date()
      };

      expect(task.id).toBe('task-id');
      expect(task.type).toBe('requirement_analysis');
      expect(task.status).toBe('pending');
      expect(task.progress).toBe(0);
    });

    it('should accept valid TaskStatus values', () => {
      const validStatuses: TaskStatus[] = [
        'pending',
        'in_progress',
        'waiting_for_dependencies',
        'blocked',
        'completed',
        'failed',
        'cancelled'
      ];

      validStatuses.forEach(status => {
        expect(typeof status).toBe('string');
      });
    });
  });

  describe('Agent types', () => {
    it('should create a valid Agent object', () => {
      const agent: Agent = {
        id: 'agent-id',
        name: 'Test Agent',
        type: 'frontend_developer',
        capabilities: ['react', 'typescript'],
        status: 'idle',
        performance: {
          tasksCompleted: 0,
          successRate: 1.0,
          averageQualityScore: 0.9,
          averageTaskDuration: 60,
          lastActive: new Date()
        },
        configuration: {}
      };

      expect(agent.id).toBe('agent-id');
      expect(agent.name).toBe('Test Agent');
      expect(agent.type).toBe('frontend_developer');
      expect(agent.status).toBe('idle');
    });

    it('should accept valid AgentType values', () => {
      const validTypes: AgentType[] = [
        'orchestrator',
        'requirements_analyst',
        'architect',
        'frontend_developer',
        'backend_developer',
        'database_engineer',
        'qa_engineer',
        'devops_engineer',
        'ui_designer'
      ];

      validTypes.forEach(type => {
        expect(typeof type).toBe('string');
      });
    });
  });

  describe('API types', () => {
    it('should create a valid ApiResponse object', () => {
      const response: ApiResponse<string> = {
        success: true,
        data: 'test data',
        metadata: {
          requestId: 'req-123',
          timestamp: new Date(),
          version: '1.0.0'
        }
      };

      expect(response.success).toBe(true);
      expect(response.data).toBe('test data');
      expect(response.metadata?.requestId).toBe('req-123');
    });

    it('should create a valid error ApiResponse object', () => {
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: {}
        }
      };

      expect(response.success).toBe(false);
      expect(response.error?.code).toBe('VALIDATION_ERROR');
      expect(response.error?.message).toBe('Invalid input');
    });
  });

  describe('User types', () => {
    it('should create a valid User object', () => {
      const user: User = {
        id: 'user-id',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user',
        preferences: {
          notifications: true,
          theme: 'dark',
          dashboardLayout: 'grid'
        },
        createdAt: new Date()
      };

      expect(user.id).toBe('user-id');
      expect(user.email).toBe('test@example.com');
      expect(user.role).toBe('user');
      expect(user.preferences.theme).toBe('dark');
    });
  });

  describe('Chat types', () => {
    it('should create a valid ChatMessage object', () => {
      const message: ChatMessage = {
        id: 'msg-id',
        projectId: 'project-id',
        type: 'user',
        content: 'Hello, how is the project going?',
        timestamp: new Date(),
        authorId: 'user-id'
      };

      expect(message.id).toBe('msg-id');
      expect(message.type).toBe('user');
      expect(message.content).toBe('Hello, how is the project going?');
    });
  });
});