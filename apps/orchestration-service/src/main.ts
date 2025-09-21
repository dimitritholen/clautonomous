import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { healthRoutes } from './routes/health.routes';
import { workflowRoutes } from './routes/workflow.routes';
import { projectRoutes } from './routes/project.routes';
import { taskRoutes } from './routes/task.routes';
import { errorHandler } from './middleware/error-handler';
import { requestId } from './middleware/request-id';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);

const PORT = process.env.ORCHESTRATION_SERVICE_PORT || 3002;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ====================
// Security Middleware
// ====================

// Helmet for security headers
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'production' ? 100 : 1000,
  message: {
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// ====================
// General Middleware
// ====================

// Compression
app.use(compression());

// Request logging
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// Body parsing with larger limits for complex orchestration data
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request ID middleware
app.use(requestId);

// ====================
// Routes
// ====================

// Health check routes
app.use('/health', healthRoutes);

// API routes
app.use('/api/workflows', workflowRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'orchestration-service',
    version: process.env.npm_package_version || '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      workflows: '/api/workflows',
      projects: '/api/projects',
      tasks: '/api/tasks',
    },
    requestId: req.requestId,
  });
});

// ====================
// Error Handling
// ====================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method,
    service: 'orchestration-service',
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
    availableEndpoints: {
      health: '/health',
      workflows: '/api/workflows',
      projects: '/api/projects',
      tasks: '/api/tasks',
    },
  });
});

// Global error handler
app.use(errorHandler);

// ====================
// Server Startup
// ====================

const startServer = async (): Promise<void> => {
  try {
    server.listen(PORT, () => {
      console.log(`🚀 Orchestration Service running on port ${PORT}`);
      console.log(`📋 Environment: ${NODE_ENV}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`🔄 Workflow API: http://localhost:${PORT}/api/workflows`);
      console.log(`📋 Project API: http://localhost:${PORT}/api/projects`);
      console.log(`📝 Task API: http://localhost:${PORT}/api/tasks`);
      console.log('');
      console.log('🤖 Orchestration Service Features:');
      console.log('   ✅ Autonomous workflow management');
      console.log('   ✅ Human checkpoint approvals');
      console.log('   ✅ Task distribution to agents');
      console.log('   ✅ Project progress tracking');
      console.log('   ✅ Event-driven architecture');
      console.log('   ✅ Transparent decision making');
      console.log('');

      if (NODE_ENV === 'development') {
        console.log('🔧 Development features enabled:');
        console.log('   📊 Mock external services');
        console.log('   🐛 Debug logging');
        console.log('   🔍 Detailed error messages');
      }
    });

    // Initialize event listeners for external service integration
    await initializeEventListeners();
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// ====================
// Event Integration
// ====================

async function initializeEventListeners(): Promise<void> {
  console.log('🔌 Initializing event listeners...');

  // In production, this would set up Redis/Kafka subscriptions
  // For MVP, we'll just log the setup
  if (process.env.MOCK_EXTERNAL_SERVICES === 'true') {
    console.log('   📡 [MOCK] Event bus connection established');
    console.log('   🎧 [MOCK] Listening for PRD processed events');
    console.log('   🎧 [MOCK] Listening for agent status changes');
    console.log('   🎧 [MOCK] Listening for task completion events');
  }

  console.log('✅ Event listeners initialized');
}

// ====================
// Graceful Shutdown
// ====================

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');

  // Close database connections, event listeners, etc.
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');

  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't crash the process in production, but log the error
  if (NODE_ENV === 'production') {
    console.error('Unhandled rejection detected in production');
  } else {
    process.exit(1);
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', error => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the server
startServer();

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }

  interface Error {
    status?: number;
  }
}
