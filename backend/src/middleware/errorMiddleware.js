export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.originalUrl}` },
  });
}

export function errorMiddleware(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && err.details.length > 0 ? { details: err.details } : {}),
      },
    });
  }

  // Duplicate unique key, e.g. catalogCode.
  if (err?.code === 11000) {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A release with this catalog code already exists.',
      },
    });
  }

  // Mongoose schema validation errors.
  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors ?? {}).map((item) => item.message);
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Release data is invalid.', details },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: { code: 'INVALID_ID', message: 'The provided release id is invalid.' },
    });
  }

  // Queries fail fast when MongoDB is not connected (bufferCommands is off).
  if (err?.name === 'MongooseError' || err?.name === 'MongoNotConnectedError') {
    return res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'The database is not available. Check MONGODB_URI and the Atlas connection.',
      },
    });
  }

  console.error('[api] Unhandled error:', err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' },
  });
}
