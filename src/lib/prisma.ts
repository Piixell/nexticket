import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = globalThis as unknown as { prisma_v3: PrismaClient };

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

export const prisma = globalForPrisma.prisma_v3 ?? new PrismaClient({
    adapter,
    log: ['error'],
});

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma_v3 = prisma;
}

export default prisma;
