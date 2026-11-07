import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';
import { seedDefaultUsers } from './controllers/authController.js';

const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas, then start the HTTP server.
connectDB()
  .then(async () => {
    // Seed default administrative & demonstration accounts idempotently
    try {
      await seedDefaultUsers();
    } catch (err) {
      console.warn('⚠️ User account seeding warning:', err.message);
    }

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🚀 MenuMargin API running on http://0.0.0.0:${PORT}`);
      console.log(`   Health    → http://localhost:${PORT}/api/health`);
      console.log(`   Auth      → http://localhost:${PORT}/api/auth/login`);
      console.log(`   DB ping   → http://localhost:${PORT}/api/health/db\n`);
    });

    // --- Graceful Application Shutdown ---
    const handleShutdown = async (signal) => {
      console.log(`\n🛑 Received ${signal}. Initiating graceful shutdown...`);
      server.close(async () => {
        console.log('   HTTP server closed.');
        try {
          await mongoose.connection.close(false);
          console.log('   MongoDB connection closed cleanly.');
          process.exit(0);
        } catch (err) {
          console.error('   Error closing MongoDB connection:', err.message);
          process.exit(1);
        }
      });

      // Force exit if graceful shutdown hangs beyond 10 seconds
      setTimeout(() => {
        console.error('   Shutdown timed out. Forcing process exit.');
        process.exit(1);
      }, 10000).unref();
    };

    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
    // On Windows, SIGINT can be broadcast to console group when child commands exit.
    // Only listen for SIGINT when not running as detached daemon.
    if (process.env.ENABLE_SIGINT_HANDLER === 'true') {
      process.on('SIGINT', () => handleShutdown('SIGINT'));
    }
  })
  .catch((err) => {
    console.error('❌ Failed to initialize application:', err.message);
    process.exit(1);
  });
