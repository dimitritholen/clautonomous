# Ultrathink - Autonomous AI Software Development Platform

Ultrathink is an autonomous AI software development platform that converts Product Requirements Documents (PRDs) into working applications with minimal human intervention, using specialized AI agents for different development functions.

## 🚀 Quick Start

### Prerequisites

- **Node.js 20+** - JavaScript runtime
- **Docker & Docker Compose** - For containerized development
- **Git** - Version control

### Local Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/ultrathink.git
   cd ultrathink
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start with Docker Compose (Recommended)**
   ```bash
   docker-compose up -d
   ```

5. **Access the application**
   - **Web Dashboard**: http://localhost:4200
   - **API Gateway**: http://localhost:3000
   - **API Health Check**: http://localhost:3000/health
   - **Database Admin**: http://localhost:5050 (pgAdmin)
   - **Redis Admin**: http://localhost:8081 (Redis Commander)
   - **Monitoring**: http://localhost:3001 (Grafana)

### Development without Docker

1. **Start databases**
   ```bash
   docker-compose up postgres redis postgres-vector -d
   ```

2. **Run services**
   ```bash
   # API Gateway
   npx nx serve api-gateway

   # Web Dashboard
   npx nx serve web-dashboard
   ```

## 🏗️ Architecture

### Microservices Overview

- **API Gateway** - Central entry point with authentication, rate limiting, and routing
- **Web Dashboard** - React frontend for user interaction
- **PRD Ingestion Service** - Processes and analyzes requirement documents
- **Orchestration Service** - Manages project workflow and task distribution
- **Development Agent** - AI-powered code generation and development
- **Progress Monitoring Service** - Real-time project progress tracking
- **Chat Service** - Interactive communication interface

### Technology Stack

- **Frontend**: React 19, TypeScript, Vite
- **Backend**: Node.js 20, Express.js, TypeScript
- **Databases**: PostgreSQL 16, Redis 7, pgvector (Vector DB)
- **Container Orchestration**: Docker, Kubernetes
- **Monitoring**: Prometheus, Grafana
- **Message Queue**: Redis (with future Kafka support)
- **CI/CD**: GitHub Actions

## 📦 Project Structure

```
ultrathink/
├── apps/                          # Applications
│   ├── web-dashboard/            # React frontend
│   ├── api-gateway/              # API Gateway service
│   ├── prd-ingestion-service/    # PRD processing service
│   ├── orchestration-service/    # Project orchestration
│   ├── development-agent/        # AI development agent
│   ├── progress-monitoring-service/ # Progress tracking
│   └── chat-service/             # Chat interface
├── libs/                         # Shared libraries
│   ├── shared-types/             # TypeScript types
│   ├── shared-utils/             # Common utilities
│   ├── database-client/          # Database abstractions
│   ├── event-bus/                # Event-driven messaging
│   ├── auth-client/              # Authentication
│   ├── logging/                  # Structured logging
│   └── monitoring/               # Metrics and monitoring
├── tools/                        # Development tools
│   ├── docker/                   # Docker configurations
│   ├── kubernetes/               # K8s manifests
│   ├── scripts/                  # Utility scripts
│   └── monitoring/               # Monitoring configs
├── docs/                         # Documentation
├── .github/workflows/            # CI/CD pipelines
└── docker-compose.yml           # Local development stack
```

## 🛠️ Development

### Available Commands

```bash
# Development
npm run dev                # Start all services in development mode
npm run build             # Build all applications
npm run test              # Run all tests
npm run lint              # Lint all code
npm run format            # Format code with Prettier

# Nx-specific commands
npx nx serve api-gateway  # Start specific service
npx nx build web-dashboard # Build specific app
npx nx test shared-types  # Test specific library
npx nx lint --all         # Lint all projects
```

### Database Management

```bash
# Initialize database
docker-compose exec postgres psql -U ultrathink -d ultrathink -f /docker-entrypoint-initdb.d/init-db.sql

# Connect to PostgreSQL
docker-compose exec postgres psql -U ultrathink -d ultrathink

# Connect to Vector Database
docker-compose exec postgres-vector psql -U ultrathink -d ultrathink_vectors
```

### Adding New Services

1. **Generate a new Node.js service**
   ```bash
   npx nx g @nx/node:app my-new-service --directory=apps/my-new-service
   ```

2. **Add to docker-compose.yml**
3. **Create Kubernetes manifests**
4. **Update CI/CD pipeline**

## 🔧 Configuration

### Environment Variables

Key environment variables for configuration:

```bash
# Application
NODE_ENV=development|production
PORT=3000
FRONTEND_URL=http://localhost:4200

# Database
DATABASE_URL=postgresql://user:pass@host:port/db
VECTOR_DATABASE_URL=postgresql://user:pass@host:port/vectordb
REDIS_URL=redis://host:port

# Security
JWT_SECRET=your-secret-key
JWT_EXPIRATION_TIME=24h

# AI Services
OPENAI_API_KEY=your-openai-key
PINECONE_API_KEY=your-pinecone-key

# Features
ENABLE_CHAT_INTERFACE=true
ENABLE_PROGRESS_MONITORING=true
ENABLE_DEVELOPMENT_AGENT=false
```

### Feature Flags

The platform uses feature flags to enable/disable functionality:

- `ENABLE_CHAT_INTERFACE` - Chat communication interface
- `ENABLE_PROGRESS_MONITORING` - Real-time progress tracking
- `ENABLE_DEVELOPMENT_AGENT` - AI code generation
- `ENABLE_MULTI_AGENT_SYSTEM` - Advanced multi-agent coordination

## 🚀 Deployment

### Docker Deployment

```bash
# Build and deploy with Docker Compose
docker-compose up --build -d

# Scale services
docker-compose up --scale api-gateway=3 -d
```

### Kubernetes Deployment

```bash
# Apply configurations
kubectl apply -f tools/kubernetes/namespace.yaml
kubectl apply -f tools/kubernetes/configmap.yaml
kubectl apply -f tools/kubernetes/secrets.yaml
kubectl apply -f tools/kubernetes/

# Check deployment status
kubectl get pods -n ultrathink
kubectl logs -f deployment/api-gateway -n ultrathink
```

### Production Considerations

1. **Security**
   - Update all default passwords and secrets
   - Configure SSL/TLS certificates
   - Set up proper network policies
   - Enable audit logging

2. **Monitoring**
   - Configure Prometheus alerts
   - Set up Grafana dashboards
   - Enable log aggregation
   - Monitor resource usage

3. **Backup**
   - Database backup strategy
   - Redis persistence configuration
   - Configuration backup

## 📊 Monitoring & Observability

### Health Checks

- **API Gateway**: http://localhost:3000/health
- **Services**: Each service exposes `/health` and `/health/ready` endpoints

### Metrics

- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001 (admin/admin)

### Logging

Structured JSON logging with correlation IDs for request tracing.

## 🧪 Testing

```bash
# Run all tests
npm run test

# Run tests for specific service
npx nx test api-gateway

# Run with coverage
npm run test -- --coverage

# Run e2e tests (when implemented)
npm run e2e
```

## 📈 Roadmap

### Phase 1: MVP Foundation (Current)
- ✅ Basic project structure and CI/CD
- ✅ API Gateway with security
- ✅ Database schema and Docker setup
- 🚧 PRD ingestion service
- 🚧 Simple orchestration
- 🚧 Progress monitoring dashboard

### Phase 2: Core Platform
- 🔄 Core development agent
- 🔄 Multi-format PRD processing
- 🔄 Advanced dashboard & metrics
- 🔄 Real-time chat interface

### Phase 3: Platform Enhancement
- ⏳ Advanced agent ecosystem
- ⏳ Multi-stack support
- ⏳ Ambiguity detection & clarification
- ⏳ Enhanced orchestration

### Phase 4: Enterprise Ready
- ⏳ SOC2 compliance
- ⏳ Enterprise integrations
- ⏳ Advanced capabilities
- ⏳ Custom deployment options

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript strict mode
- Write tests for new features
- Use conventional commits
- Update documentation
- Ensure CI/CD passes

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with modern September 2025 best practices
- Nx for monorepo management
- Express.js and React ecosystems
- PostgreSQL and Redis communities

---

**Note**: This is an early-stage platform. Features marked with 🚧 are in development, 🔄 are planned for next phase, and ⏳ are future enhancements.