import { PrismaClient } from '../generated/prisma/client.ts';
import { PrismaPg } from '@prisma/adapter-pg';
export { transaction } from './transaction.js';

export function createDatabase(url = process.env.DATABASE_URL) {
  if (!url || !/^postgres(ql)?:\/\//.test(url))
    throw new Error('Set DATABASE_URL to your PostgreSQL connection string in backend/.env.');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, max: 5 }) });
}
