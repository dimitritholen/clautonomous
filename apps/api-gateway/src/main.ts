import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    credentials: true,
  },
});

const PORT = process.env.PORT || 3000;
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
        connectSrc: ["'self'", 'ws:', 'wss:'],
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
  max: NODE_ENV === 'production' ? 100 : 1000, // Limit each IP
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

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request ID middleware
app.use((req, res, _next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-ID', req.requestId);
  _next();
});

// ====================
// Health Check
// ====================

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: NODE_ENV,
    requestId: req.requestId,
  });
});

app.get('/health/ready', (req, res) => {
  // Add database connectivity checks here
  res.status(200).json({
    status: 'ready',
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  });
});

// ====================
// API Routes
// ====================

// Auth routes
app.use('/api/auth', (req, res, _next) => {
  // Proxy to auth service
  res.status(501).json({
    error: 'Auth service not implemented yet',
    requestId: req.requestId,
  });
});

// Projects routes
app.use('/api/projects', (req, res, _next) => {
  // Proxy to orchestration service
  res.status(501).json({
    error: 'Projects service not implemented yet',
    requestId: req.requestId,
  });
});

// PRD ingestion routes
app.use('/api/prd', (req, res, _next) => {
  // Proxy to PRD ingestion service
  res.status(501).json({
    error: 'PRD ingestion service not implemented yet',
    requestId: req.requestId,
  });
});

// Progress monitoring routes
app.use('/api/progress', (req, res, _next) => {
  // Proxy to progress monitoring service
  res.status(501).json({
    error: 'Progress monitoring service not implemented yet',
    requestId: req.requestId,
  });
});

// Chat interface routes
app.use('/api/chat', (req, res, _next) => {
  // Proxy to chat service
  res.status(501).json({
    error: 'Chat service not implemented yet',
    requestId: req.requestId,
  });
});

// Development agent routes
app.use('/api/development', (req, res, _next) => {
  // Proxy to development agent service
  res.status(501).json({
    error: 'Development agent service not implemented yet',
    requestId: req.requestId,
  });
});

// ====================
// WebSocket Handling
// ====================

io.on('connection', socket => {
  console.log(`Client connected: ${socket.id}`);

  // Join project-specific rooms
  socket.on('join_project', (projectId: string) => {
    socket.join(`project_${projectId}`);
    console.log(`Socket ${socket.id} joined project ${projectId}`);
  });

  // Leave project rooms
  socket.on('leave_project', (projectId: string) => {
    socket.leave(`project_${projectId}`);
    console.log(`Socket ${socket.id} left project ${projectId}`);
  });

  // Handle chat messages
  socket.on('chat_message', data => {
    // Broadcast to project room
    socket.to(`project_${data.projectId}`).emit('chat_message', data);
  });

  // Handle progress updates
  socket.on('progress_update', data => {
    // Broadcast to project room
    socket.to(`project_${data.projectId}`).emit('progress_update', data);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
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
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Global error handler:', err);

    const statusCode = err.status || 500;
    const message =
      NODE_ENV === 'production' ? 'Internal server error' : err.message;

    res.status(statusCode).json({
      error: message,
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
      ...(NODE_ENV !== 'production' && { stack: err.stack }),
    });
  }
);

// ====================
// Server Startup
// ====================

const startServer = async (): Promise<void> => {
  try {
    server.listen(PORT, () => {
      console.log(`🚀 API Gateway running on port ${PORT}`);
      console.log(`📋 Environment: ${NODE_ENV}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`🌐 WebSocket enabled for real-time updates`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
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
