// Prisma PG adapter lets Prisma 7 connect directly to Postgres
import { PrismaPg } from '@prisma/adapter-pg';

// Import Prisma client package (CommonJS-safe style for Node 24)
import prismaPkg from '@prisma/client';
const { PrismaClient } = prismaPkg;

// Ensure DATABASE_URL exists before app starts
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

// Build a Postgres adapter using your .env connection string
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// Create and export one shared Prisma client instance
export const prisma = new PrismaClient({ adapter });
export default prisma;