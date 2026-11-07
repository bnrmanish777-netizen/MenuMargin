/**
 * Global error-handling middleware for MenuMargin.
 * Sanitizes errors and returns consistent JSON responses without leaking
 * database credentials or internal stack traces in production.
 */

/** Catches requests to unknown routes */
export const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/** Central error handler */
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Internal Server Error';

  // Handle Payload Too Large (Express body-parser size limit exceeded)
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload too large. Maximum allowed size is 100KB.';
  }

  // Handle Malformed JSON payload
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON syntax in request body.';
  }

  // Handle JWT verification failures
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token signature.';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired. Please sign in again.';
  }

  // Handle Mongoose CastError (e.g. malformed ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid format for field "${err.path}": ${err.value}`;
  }

  // Handle Mongoose Schema Validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const errors = Object.values(err.errors).map((e) => e.message);
    message = `Validation Error: ${errors.join('; ')}`;
  }

  // Handle Mongo duplicate key errors (code 11000)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate record: A document with this ${duplicateField} already exists.`;
  }

  // Sanitize message to never expose MongoDB URIs or passwords
  if (typeof message === 'string') {
    message = message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[DATABASE_URI_REDACTED]');
  }

  // In production, mask internal server error details to prevent information leakage
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && statusCode === 500) {
    message = 'An unexpected internal server error occurred. Please contact system support.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && {
      name: err.name,
      stack: err.stack,
    }),
  });
};
