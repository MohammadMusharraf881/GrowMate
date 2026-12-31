import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { isAllowedOrigin } from './config/origins.js';
import { AppError } from './utils/AppError.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import collaboratorRoutes from './routes/collaboratorRoutes.js';
import invitationRoutes from './routes/invitationRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { csrfProtection } from './middleware/csrf.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Trust first reverse proxy (Render) for accurate client IP in rate limiting
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// Strict CORS allowlist with credentials support for cookie-based auth
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError('Not allowed by CORS', 403, 'CORS_ORIGIN_MISMATCH'));
    },
    credentials: true,
  })
);

// Global API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later.',
    },
  },
});

app.use('/api', apiLimiter);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api/v1', csrfProtection);

// Health check
app.use('/api', healthRoutes);

// API v1 routes (focused collaborative project-building platform)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/collaborators', collaboratorRoutes);
app.use('/api/v1/invitations', invitationRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', reviewRoutes);
app.use('/api/v1', applicationRoutes);
app.use('/api/v1', workspaceRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
