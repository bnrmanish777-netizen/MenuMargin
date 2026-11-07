import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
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
import { sanitizeNoSql, validateObjectIdParams } from './middleware/securitySanitizer.js';
import { requireDatabaseConnection } from './middleware/dbCheck.js';

const app = express();

// Trust reverse proxy (Render, Heroku, Cloudflare, AWS ALB) for accurate client IP rate limiting
app.set('trust proxy', 1);

// --- 1. Security Headers (Helmet) ---
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows flexible SPA asset loading across deployment origins
    crossOriginEmbedderPolicy: false,
    frameguard: { action: 'sameorigin' }, // Anti-clickjacking
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// --- 2. CORS Allowlist Configuration ---
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5000'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, server-to-server health probes)
      if (!origin) return callback(null, true);

      // Check exact allowlist match (configured production domain)
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Allow trusted project-specific preview deployments only (menumargin-*.vercel.app)
      // Unrestricted wildcard matching for any *.vercel.app domain is explicitly prohibited
      if (/^https:\/\/menumargin(-[a-zA-Z0-9_-]+)?\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }

      // In development mode only, permit local development ports
      if (process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked: Origin "${origin}" is not permitted.`));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Enforce-Auth'],
    credentials: true,
    optionsSuccessStatus: 204,
  })
);

// --- 3. Payload Body Size Limiting (Denial of Service Prevention) ---
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// --- 4. Logging & Rate Limiting ---
app.use(requestLogger);

// --- 5. NoSQL Injection & Parameter Sanitization ---
app.use(sanitizeNoSql);
app.use(validateObjectIdParams);

// --- 6. Unrestricted Health Diagnostics ---
app.use('/api', healthRouter);

// --- 7. Rate Limiter for Application APIs ---
app.use('/api', apiLimiter);

// --- 8. Authentication Routes (User Registration, Login, Profile) ---
app.use('/api/auth', authRouter);

// --- 9. Database-Backed Business Resources ---
// Guarded with fast-fail database readiness checks
app.use('/api/ingredients', requireDatabaseConnection, ingredientsRouter);
app.use('/api/recipes', requireDatabaseConnection, recipesRouter);
app.use('/api/dashboard', requireDatabaseConnection, dashboardRouter);
app.use('/api/impact', requireDatabaseConnection, impactRouter);
app.use('/api/analytics', requireDatabaseConnection, analyticsRouter);
app.use('/api/sales', requireDatabaseConnection, salesRouter);
app.use('/api/reports', requireDatabaseConnection, reportsRouter);

// --- 10. 404 & Centralized Error Handling ---
app.use(notFound);
app.use(errorHandler);

export default app;
