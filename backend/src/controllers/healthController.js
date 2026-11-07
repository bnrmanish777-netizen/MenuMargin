import mongoose from 'mongoose';

/** Maps Mongoose readyState integers to human-readable labels. */
const dbStateLabel = (state) =>
  ({ 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' }[state] ?? 'unknown');

/**
 * GET /api/health
 * Returns API status and current MongoDB connection state.
 */
export const getHealth = (_req, res) => {
  const dbState = mongoose.connection.readyState;
  const isConnected = dbState === 1;

  res.status(200).json({
    success: true,
    message: 'MenuMargin API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    database: {
      status: dbStateLabel(dbState),
      connected: isConnected,
      // Only expose the db name, never the connection string
      name: isConnected ? mongoose.connection.name : null,
    },
  });
};

/**
 * GET /api/health/db
 * Performs an active ping against the connected database.
 * Returns 200 on success, 503 if the database is unreachable.
 */
export const getDbHealth = async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected',
        database: { status: dbStateLabel(mongoose.connection.readyState), pingOk: false },
      });
    }

    // Issue a lightweight admin ping command
    await mongoose.connection.db.admin().ping();

    res.status(200).json({
      success: true,
      message: 'Database ping successful',
      database: {
        status: 'connected',
        name: mongoose.connection.name,
        host: mongoose.connection.host,
        pingOk: true,
      },
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'Database ping failed',
      database: { status: 'error', pingOk: false },
      // Surface the error message in development only
      ...(process.env.NODE_ENV === 'development' && { error: err.message }),
    });
  }
};
