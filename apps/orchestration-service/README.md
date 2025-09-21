# Orchestration Service

The Simple Project Orchestration service is the core component of the Ultrathink platform that manages project workflows, task distribution, and autonomous decision-making with human oversight.

## Features

- **Autonomous Workflow Management**: Automatically creates and manages project workflows through different phases
- **Human Checkpoint Approvals**: Requires human approval for critical architectural and deployment decisions
- **Task Distribution**: Intelligently assigns tasks to appropriate agents based on capabilities
- **Event-Driven Architecture**: Integrates with other services through domain events
- **Transparent Decision Making**: All autonomous decisions are logged with reasoning and confidence scores
- **Progress Monitoring**: Real-time tracking of project and task progress

## Architecture

### Core Components

- **WorkflowService**: Manages workflow creation, phase transitions, and autonomous decision-making
- **TaskService**: Handles task creation, assignment, progress tracking, and quality assessment
- **DataStoreService**: Database operations for projects, workflows, tasks, and agents
- **EventService**: Event publishing and handling for service integration

### Database Schema

The service uses the following main tables:

- `workflows` - Workflow definitions and state
- `orchestration_tasks` - Individual tasks within workflows
- `approvals` - Human checkpoint approvals
- `workflow_decisions` - Autonomous decisions with reasoning
- `workflow_events` - Event history for audit trails

## API Endpoints

### Workflow Management

- `POST /api/workflows` - Create new workflow
- `GET /api/workflows/:id` - Get workflow details
- `POST /api/workflows/:id/start` - Start workflow execution
- `POST /api/workflows/:id/approve` - Approve human checkpoint
- `POST /api/workflows/:id/decisions` - Make autonomous decision
- `GET /api/workflows/:id/status` - Get workflow status and metrics

### Project Orchestration

- `POST /api/projects` - Create project from PRD
- `GET /api/projects/:id` - Get project details
- `POST /api/projects/:id/workflows` - Start new workflow for project
- `PATCH /api/projects/:id` - Update project status
- `GET /api/projects/:id/tasks` - Get project tasks
- `GET /api/projects/:id/status` - Get comprehensive project status

### Task Management

- `GET /api/tasks` - List tasks with filtering
- `GET /api/tasks/:id` - Get task details
- `PATCH /api/tasks/:id` - Update task status/progress
- `POST /api/tasks/:id/assign` - Assign task to agent
- `POST /api/tasks/:id/progress` - Update task progress
- `POST /api/tasks/:id/fail` - Mark task as failed

## Setup and Development

### Prerequisites

- Node.js >= 20.0.0
- PostgreSQL database
- Redis (for event bus)

### Environment Variables

Create a `.env` file with the following variables:

```bash
# Service Configuration
NODE_ENV=development
ORCHESTRATION_SERVICE_PORT=3002
FRONTEND_URL=http://localhost:4200

# Database
DATABASE_URL=postgresql://ultrathink:ultrathink@localhost:5432/ultrathink
DATABASE_SSL=false
DATABASE_POOL_SIZE=10

# Redis for Event Bus
REDIS_URL=redis://localhost:6379

# External Service URLs
PRD_SERVICE_URL=http://localhost:3001
EVENT_BUS_URL=redis://localhost:6379

# Feature Flags
MOCK_EXTERNAL_SERVICES=true
ENABLE_DEBUG_LOGGING=true
```

### Database Setup

1. Run the base schema: `psql -f tools/scripts/init-db.sql`
2. Run orchestration extensions: `psql -f apps/orchestration-service/src/assets/orchestration-schema.sql`

### Running the Service

```bash
# Development
npx nx serve orchestration-service

# Production build
npx nx build orchestration-service
node dist/apps/orchestration-service/main.js
```

### Testing

```bash
# Run tests
npx nx test orchestration-service

# Health check
curl http://localhost:3002/health

# Create a workflow
curl -X POST http://localhost:3002/api/workflows \
  -H "Content-Type: application/json" \
  -d '{"projectId": "test-project", "userId": "test-user"}'
```

## Autonomous Decision Making

The service makes autonomous decisions for:

- **Technology Choices**: Framework and library selection
- **Architecture Patterns**: Microservices vs monolith, etc.
- **Deployment Strategies**: Containerization, environment setup
- **Testing Approaches**: Test strategy and coverage requirements

All decisions include:

- Confidence score (0-1)
- Detailed reasoning
- Available options considered
- Transparent audit trail

## Human Checkpoints

Human approval is required for:

- Architecture reviews
- Design approvals
- Code reviews (when configured)
- Deployment approvals
- Major technical decisions

## Integration Points

### Incoming Events

- `prd_processed` - From PRD Ingestion Service
- `task_completed` - From Development Agents
- `agent_status_changed` - From Agent Management

### Outgoing Events

- `workflow_created`, `workflow_started`, `phase_completed`
- `task_assigned`, `task_completed`, `task_failed`
- `checkpoint_created`, `checkpoint_approved`
- `decision_made`

## Quality Gates

The service enforces quality gates at each phase:

- **Requirements Analysis**: Completeness, clarity, feasibility
- **Development**: Code quality, test coverage, documentation
- **Testing**: Test results, coverage thresholds
- **Deployment**: Security checks, performance validation

## Monitoring and Observability

- Request ID tracking for distributed tracing
- Comprehensive error logging with context
- Performance metrics for tasks and workflows
- Quality score tracking for continuous improvement
- Event sourcing for complete audit trails

## Security

- Helmet.js for security headers
- CORS configuration
- Rate limiting
- Input validation
- SQL injection prevention through parameterized queries

## Scalability Considerations

- Connection pooling for database
- Event-driven architecture for loose coupling
- Stateless service design
- Horizontal scaling support
- Caching strategies (future enhancement)

## Future Enhancements

- Real-time WebSocket updates
- Advanced AI decision-making
- Multi-tenant support
- Advanced workflow templates
- Integration with external project management tools
- Performance optimization with caching
- Advanced retry and circuit breaker patterns
