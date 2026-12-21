import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Rate limiter for AI-powered analysis and reanalysis endpoints.
 * Disabled in 'test' environment to allow deterministic integration test runs.
 */
export const aiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_AI,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    error: {
      message: 'Too many analysis requests. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    },
  },
});
