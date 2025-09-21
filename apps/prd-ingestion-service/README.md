# PRD Ingestion Service

The PRD Ingestion Service is a critical component of the Ultrathink autonomous AI software development platform. It handles the upload, analysis, and processing of Product Requirement Documents (PRDs) to extract structured requirements for the orchestration service.

## Features

- **PRD Upload**: Support for text, markdown, and PDF formats
- **Intelligent Text Processing**: Automatically extracts requirements from PRD content
- **Requirement Classification**: Categorizes requirements as must/should/could/won't
- **Effort Estimation**: Provides small/medium/large effort estimates
- **Event-Driven Architecture**: Emits events for integration with orchestration service
- **RESTful API**: Comprehensive API with validation and error handling
- **In-Memory Storage**: Fast data access (ready for database integration)
- **Comprehensive Testing**: 79+ passing tests with good coverage

## API Endpoints

### Core PRD Operations

#### Upload PRD
```
POST /api/prd/upload
Content-Type: application/json

{
  "title": "Authentication System",
  "content": "The system must provide secure user authentication...",
  "format": "text", // "text" | "markdown" | "pdf"
  "metadata": {} // optional
}
```

#### Get PRD
```
GET /api/prd/{id}
```

#### List PRDs (with pagination)
```
GET /api/prd?page=1&limit=10
```

#### Analyze PRD
```
POST /api/prd/{id}/analyze
Content-Type: application/json

{
  "forceReprocess": false // optional
}
```

#### Get Requirements
```
GET /api/prd/{id}/requirements
GET /api/prd/{id}/requirements?category=must
```

#### Update Status
```
PUT /api/prd/{id}/status
Content-Type: application/json

{
  "status": "processing", // "uploaded" | "processing" | "analyzed" | "failed"
  "error": "optional error message"
}
```

#### Delete PRD
```
DELETE /api/prd/{id}
```

### Utility Endpoints

#### Search PRDs
```
GET /api/prd/search?q=authentication&page=1&limit=10
```

#### Get Processing Status
```
GET /api/prd/{id}/status
```

#### Get Statistics
```
GET /api/prd/stats
```

#### Health Check
```
GET /health
GET /health/ready
```

#### Events (Debug)
```
GET /api/prd/events/recent?limit=10
GET /api/prd/{id}/events
```

## Data Models

### PRD
```typescript
interface PRD {
  id: string;
  title: string;
  description: string;
  content: string;
  format: 'text' | 'markdown' | 'pdf' | 'audio_transcript';
  metadata: Record<string, unknown>;
  status: 'uploaded' | 'processing' | 'analyzed' | 'failed';
  uploadedAt: Date;
  analyzedAt?: Date;
  requirements?: Requirement[];
  error?: string;
  userId: string;
}
```

### Requirement
```typescript
interface Requirement {
  id: string;
  prdId: string;
  type: 'functional' | 'non_functional' | 'technical' | 'business';
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0-1 score
  dependencies: string[];
  tags: string[];
  category: 'must' | 'should' | 'could' | 'wont';
  estimatedEffort: 'small' | 'medium' | 'large';
  acceptanceCriteria: string[];
}
```

## Text Processing

The service includes intelligent text processing that:

1. **Parses Content**: Handles markdown headers and plain text sections
2. **Extracts Requirements**: Identifies must/should/could/won't patterns
3. **Classifies Types**: Determines functional, non-functional, technical, or business requirements
4. **Estimates Effort**: Analyzes complexity to provide effort estimates
5. **Generates Criteria**: Creates acceptance criteria for each requirement
6. **Tags Content**: Extracts relevant domain tags

## Event Integration

The service emits events for orchestration service integration:

- `prd.uploaded`: When a PRD is successfully uploaded
- `prd.analysis.started`: When analysis begins
- `prd.analysis.completed`: When analysis completes successfully
- `prd.analysis.failed`: When analysis fails
- `prd.requirements.extracted`: When requirements are successfully extracted

## Development

### Start the Service
```bash
npx nx serve prd-ingestion-service
```

### Build the Service
```bash
npx nx build prd-ingestion-service
```

### Run Tests
```bash
npx nx test prd-ingestion-service
```

### Environment Variables
```
PRD_SERVICE_PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:4200
```

## Architecture

The service follows clean architecture principles:

- **Routes**: Handle HTTP requests and validation
- **Services**: Business logic and orchestration
- **Data Store**: In-memory storage (ready for database integration)
- **Text Processor**: Intelligent requirement extraction
- **Event Service**: Integration with orchestration
- **Middleware**: Request validation, error handling, CORS

## File Structure

```
apps/prd-ingestion-service/
├── src/
│   ├── main.ts                 # Express app setup
│   ├── middleware/             # Request middleware
│   ├── routes/                 # API route handlers
│   ├── services/               # Business logic
│   ├── types/                  # TypeScript types
│   └── utils/                  # Validation schemas
├── jest.config.ts              # Test configuration
├── project.json                # Nx project config
└── README.md                   # This file
```

## Testing

The service includes comprehensive testing:

- **Text Processor Tests**: Validate requirement extraction logic
- **PRD Service Tests**: Test business logic and event emission
- **API Route Tests**: End-to-end API testing with supertest
- **Validation Tests**: Schema validation testing

Current test status: 79+ passing tests with good coverage.

## Integration

The service is designed to integrate with:

- **API Gateway**: Routes PRD requests to this service
- **Orchestration Service**: Receives events when PRDs are processed
- **Web Dashboard**: Provides UI for PRD management
- **Chat Service**: Can reference PRD requirements in conversations

## Next Steps

For database integration:
1. Implement PostgreSQL repositories in `@ultrathink/database-client`
2. Replace `DataStoreService` with database repositories
3. Add database migrations for PRD and requirement tables
4. Update connection pooling and transaction management

For production deployment:
1. Add proper logging configuration
2. Implement rate limiting and security headers
3. Add monitoring and health check endpoints
4. Configure environment-specific settings