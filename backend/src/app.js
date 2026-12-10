
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import connectDB from './config/db.js';

import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import ingredientsRouter from './routes/ingredients.js';
import recipesRouter from './routes/recipes.js';
import dashboardRouter from './routes/dashboard.js';
import impactRouter from './routes/impact.js';
import analyticsRouter from './routes/analytics.js';
import salesRouter from './routes/sales.js';
import reportsRouter from './routes/reports.js';

import { requestLogger } from './middleware/logger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import {
  sanitizeNoSql,
  validateObjectIdParams
} from './middleware/securitySanitizer.js';
import { requireDatabaseConnection } from './middleware/dbCheck.js';

const app = express();

// Trust Vercel reverse proxy.
app.set('trust proxy', 1);

// 1. Security Headers
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: { action: 'sameorigin' },
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin'
    }
  })
);

// 2. CORS Configuration
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5000'
    ];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Trusted MenuMargin Vercel deployments.
      if (
        /^https:\/\/menumargin(-[a-zA-Z0-9_-]+)?\.vercel\.app$/.test(origin)
      ) {
        return callback(null, true);
      }

      // Local development only.
      if (
        process.env.NODE_ENV !== 'production' &&
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }

      return callback(
        new Error(`CORS blocked: Origin "${origin}" is not permitted.`)
      );
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Enforce-Auth'
    ],
    credentials: true,
    optionsSuccessStatus: 204
  })
);

// 3. Request Body Limits
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// 4. Request Logging
app.use(requestLogger);

// 5. Security Sanitization
app.use(sanitizeNoSql);
app.use(validateObjectIdParams);

// 6. MongoDB Initialization
// Reuses the connection when the serverless instance stays warm.
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('Database initialization failed:', err.message);

    // Let health routes report the actual database status.
    if (
      req.path === '/health' ||
      req.path === '/health/db'
    ) {
      return next();
    }

    return res.status(503).json({
      success: false,
      message: 'Database service is temporarily unavailable.',
      databaseStatus: {
        status: 'disconnected'
      }
    });
  }
});

// 7. Health Routes
app.use('/api', healthRouter);

// 8. API Rate Limiting
app.use('/api', apiLimiter);

// 9. Authentication Routes
app.use('/api/auth', authRouter);

// 10. Database-Backed Routes
app.use(
  '/api/ingredients',
  requireDatabaseConnection,
  ingredientsRouter
);

app.use(
  '/api/recipes',
  requireDatabaseConnection,
  recipesRouter
);

app.use(
  '/api/dashboard',
  requireDatabaseConnection,
  dashboardRouter
);

app.use(
  '/api/impact',
  requireDatabaseConnection,
  impactRouter
);

app.use(
  '/api/analytics',
  requireDatabaseConnection,
  analyticsRouter
);

app.use(
  '/api/sales',
  requireDatabaseConnection,
  salesRouter
);

app.use(
  '/api/reports',
  requireDatabaseConnection,
  reportsRouter
);

// 11. 404 Handler
app.use(notFound);

// 12. Centralized Error Handler
app.use(errorHandler);

export default app;
