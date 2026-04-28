import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma_v3: PrismaClient };

export const prisma = globalForPrisma.prisma_v3 ?? new PrismaClient({
    accelerateUrl: process.env.DATABASE_URL,
    log: ['error'],
});

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma_v3 = prisma;
}

export default prisma;
