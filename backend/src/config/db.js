import dns from 'dns';
import mongoose from 'mongoose';

/**
 * Connects to MongoDB Atlas using the MONGODB_URI environment variable.
 * Exits the process if the initial connection fails so the server never
 * starts in a broken state.
 *
 * Root-cause note: Node 24's c-ares resolver defaults to 127.0.0.1 on some
 * Windows setups where the system DNS is handled by the Windows DNS Client
 * service rather than a local stub resolver.  We override the DNS server list
 * with the router/gateway address so SRV lookups for mongodb+srv:// succeed.
 */

// DNS resolution configuration:
// On Windows with Node 24, c-ares can default to 127.0.0.1 where SRV lookups fail.
// On Linux/Render, cloud container DNS must be preserved without local gateway IPs.
if (process.env.DNS_SERVER) {
  dns.setServers([process.env.DNS_SERVER, '8.8.8.8']);
} else if (process.platform === 'win32') {
  try {
    dns.setServers(['192.168.1.1', '8.8.8.8']);
  } catch {
    // fallback to default system DNS
  }
}

const MONGOOSE_OPTIONS = {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('❌ MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, MONGOOSE_OPTIONS);

    // Extract safe metadata – never log the full URI (contains password)
    const { host, name } = conn.connection;
    console.log(`✅ MongoDB connected  host=${host}  db=${name}`);

    // Event listeners for connection monitoring
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB connection lost. Attempting auto-reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB reconnected successfully.');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB runtime error:', err.message);
    });
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }
};

export const isDBConnected = () => mongoose.connection.readyState === 1;

export default connectDB;
