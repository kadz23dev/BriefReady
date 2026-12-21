import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError('API endpoint not found.', 404, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { message: err.message, code: err.code },
    });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      error: {
        message: firstIssue?.message || 'Invalid request payload.',
        code: 'VALIDATION_ERROR',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      error: { message: 'Invalid analysis ID format.', code: 'INVALID_ID' },
    });
    return;
  }

  if (
    err instanceof mongoose.Error &&
    (err.name === 'MongoNetworkError' || err.name === 'MongooseServerSelectionError')
  ) {
    res.status(503).json({
      error: {
        message: 'Database connection unavailable. Please ensure MongoDB is running.',
        code: 'DB_UNAVAILABLE',
      },
    });
    return;
  }

  console.error('Unhandled server error:', err);
  res.status(500).json({
    error: {
      message: 'An unexpected server error occurred.',
      code: 'INTERNAL_ERROR',
    },
  });
}
