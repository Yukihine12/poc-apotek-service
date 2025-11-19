// prisma/seed.js
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Mulai seeding database...');

  // --- 1. Reset Database (Opsional: Hapus data lama biar bersih) ---
  // Hati-hati, ini akan menghapus data yang ada!
  // await prisma.stockMovement.deleteMany();
  // await prisma.product.deleteMany();
  // await prisma.brand.deleteMany();
  // await prisma.category.deleteMany();
  // await prisma.supplier.deleteMany();
  // await prisma.customer.deleteMany();
  // await prisma.user.deleteMany();
  // await prisma.role.deleteMany();

  // --- 2. Setup Role & User Admin ---
  const adminRole = await prisma.role.upsert({
    where: { code: 'ADMIN' },
    update: {},
    create: { code: 'ADMIN', name: 'admin', description: 'Super Administrator' },
  });

  const password = await bcrypt.hash('admin', 10);
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: { password, roleId: adminRole.id },
    create: {
      username: 'admin',
      password,
      fullName: 'Super Admin',
      roleId: adminRole.id,
      isActive: true,
    },
  });
  console.log('✅ User Admin siap.');

  // --- 3. Master Data (Kategori & Brand) ---
  const catObat = await prisma.category.create({ data: { code: 'CAT001', name: 'Obat Bebas' } });
  const catAlkes = await prisma.category.create({ data: { code: 'CAT002', name: 'Alat Kesehatan' } });
  
  const brandSanbe = await prisma.brand.create({ data: { code: 'BRD001', name: 'Sanbe Farma' } });
  const brandKalbe = await prisma.brand.create({ data: { code: 'BRD002', name: 'Kalbe Farma' } });
  const brandOmron = await prisma.brand.create({ data: { code: 'BRD003', name: 'Omron' } });
  console.log('✅ Kategori & Brand siap.');

  // --- 4. Supplier & Customer ---
  const supplierA = await prisma.supplier.create({
    data: { code: 'SUP001', name: 'PT. Anugrah Argon Medica', phone: '021-1234567', address: 'Jakarta' }
  });
  const supplierB = await prisma.supplier.create({
    data: { code: 'SUP002', name: 'PT. Enseval Putera', phone: '021-7654321', address: 'Bekasi' }
  });

  await prisma.customer.create({
    data: { code: 'CUST001', name: 'Pelanggan Umum', phone: '0800000000', address: '-' }
  });
  console.log('✅ Supplier & Customer siap.');

  // --- 5. Produk & Stok Awal ---
  const products = [
    {
      sku: 'PRD001', barcode: '899123456001', name: 'Sanmol Tablet 500mg',
      price: 5000, buyPrice: 3500, stock: 100, minStock: 10, unit: 'Strip',
      categoryId: catObat.id, brandId: brandSanbe.id, supplierId: supplierA.id,
      location: 'Rak A1', expiredDate: new Date('2026-01-01')
    },
    {
      sku: 'PRD002', barcode: '899123456002', name: 'Promag Tablet',
      price: 8000, buyPrice: 6000, stock: 50, minStock: 5, unit: 'Blister',
      categoryId: catObat.id, brandId: brandKalbe.id, supplierId: supplierB.id,
      location: 'Rak A2', expiredDate: new Date('2025-12-31')
    },
    {
      sku: 'ALK001', barcode: '455000123', name: 'Omron Tensimeter Digital',
      price: 500000, buyPrice: 350000, stock: 5, minStock: 2, unit: 'Unit',
      categoryId: catAlkes.id, brandId: brandOmron.id, supplierId: supplierA.id,
      location: 'Etalase Kaca', description: 'Garansi 2 Tahun'
    }
  ];

  for (const p of products) {
    const product = await prisma.product.create({ data: p });
    
    // Buat History Stok Awal Manual (karena seed tidak lewat controller)
    if (p.stock > 0) {
      await prisma.stockMovement.create({
        data: {
          referenceNo: `INIT-${p.sku}`,
          movementType: 'in',
          productId: product.id,
          quantity: p.stock,
          stockBefore: 0,
          stockAfter: p.stock,
          notes: 'Stok Awal (Seeding)',
          userId: adminUser.id,
          supplierId: p.supplierId
        }
      });
    }
  }
  console.log('✅ Produk & Stok Awal siap.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });