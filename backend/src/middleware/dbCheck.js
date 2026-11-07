import mongoose from 'mongoose';

/**
 * Middleware: Checks whether the MongoDB Atlas connection is healthy.
 * If the connection is broken or reconnecting, fails fast with 503 Service Unavailable
 * rather than allowing requests to hang or leak unhandled socket timeouts.
 */
export function requireDatabaseConnection(_req, res, next) {
  // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database service is currently unavailable. Please try again shortly.',
      databaseStatus: {
        readyState: mongoose.connection.readyState,
        status: 'disconnected',
      },
    });
  }
  return next();
}

