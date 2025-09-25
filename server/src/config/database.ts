import { Pool } from 'pg';
import { Redis } from '@upstash/redis';
import dotenv from 'dotenv';

dotenv.config();

// PostgreSQL Configuration for Neon
export const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Required for Neon
  max: 10, // Lower for Neon free tier
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Redis Configuration for Upstash
export let redisClient: Redis;

try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redisClient = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    console.log('✅ Redis client initialized (Upstash REST)');
  } else {
    console.log('⚠️ Redis environment variables not found, running without Redis');
  }
} catch (error) {
  console.error('❌ Redis initialization failed:', error);
}

// Test connections only (tables already exist in Neon)
export const initializeDatabase = async () => {
  try {
    // Test PostgreSQL connection
    const client = await pgPool.connect();
    const result = await client.query('SELECT NOW(), version()');
    client.release();
    console.log('✅ Connected to Neon PostgreSQL:', result.rows[0].now);

    // Test Redis connection
    if (redisClient) {
      try {
        const pong = await redisClient.ping();
        console.log('✅ Connected to Redis (Upstash):', pong);
      } catch (redisError) {
        console.warn('⚠️ Redis connection test failed:', redisError);
      }
    }

    // List existing tables for verification
    await listExistingTables();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
};

// Function to list existing tables in Neon
const listExistingTables = async () => {
  try {
    const result = await pgPool.query(`
            SELECT table_name,
                   (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
            FROM information_schema.tables t
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `);

    console.log('📋 Existing tables in Neon:');
    result.rows.forEach((row, index) => {
      console.log(`  ${index + 1}. ${row.table_name} (${row.column_count} columns)`);
    });
  } catch (error) {
    console.error('❌ Error listing tables:', error);
  }
};

// Graceful shutdown
export const closeDatabase = async () => {
  try {
    await pgPool.end();
    console.log('✅ Database connections closed');
  } catch (error) {
    console.error('❌ Error closing database connections:', error);
  }
};
