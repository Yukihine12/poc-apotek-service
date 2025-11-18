import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
    log: process.env.NODE_ENV === 'development' 
        ? ['query', 'info', 'warn', 'error'] 
        : ['error'],
    errorFormat: 'pretty',
});

// Test koneksi database
prisma.$connect()
    .then(() => console.log('✅ Database connected'))
    .catch((err) => {
        console.error('❌ Database connection failed:', err);
        process.exit(1);
    });

// Graceful shutdown
process.on('beforeExit', async () => {
    await prisma.$disconnect();
    console.log('👋 Database disconnected');
});

export default prisma;