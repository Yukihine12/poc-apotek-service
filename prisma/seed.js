// File: prisma/seed.js
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Mulai seeding database...');

  // 1. Buat Role Admin (jika belum ada)
  const adminRole = await prisma.role.upsert({
    where: { code: 'ADMIN' },
    update: {},
    create: {
      code: 'ADMIN',
      name: 'admin', // Pastikan huruf kecil sesuai logika controller
      description: 'Super Administrator',
    },
  });

  console.log('✅ Role Admin siap.');

  // 2. Buat User Admin (Password: "admin")
  // Kita hash dulu passwordnya agar aman
  const hashedPassword = await bcrypt.hash('admin', 10);

  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
        password: hashedPassword, // Update password jika user sudah ada
        roleId: adminRole.id
    },
    create: {
      username: 'admin',
      password: hashedPassword,
      fullName: 'Super Admin',
      roleId: adminRole.id,
      isActive: true,
    },
  });

  console.log(`✅ User Admin siap: ${adminUser.username}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
  