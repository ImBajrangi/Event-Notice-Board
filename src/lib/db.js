import { PrismaClient } from '@prisma/client';

const prismaClientSingleton = () => {
  return new PrismaClient();
};

const globalForPrisma = globalThis;

let prisma = globalForPrisma.prismaGlobal ?? prismaClientSingleton();

// Defensive check to handle hot-reloads during database schema updates
if (prisma && (!prisma.user || !prisma.registration)) {
  prisma = prismaClientSingleton();
}

export default prisma;

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaGlobal = prisma;
}
