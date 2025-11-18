import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Create Roles
    const adminRole = await prisma.role.upsert({
        where: { code: '0001' },
        update: {},
        create: {
            code: '0001',
            name: 'admin',
            description: 'Administrator dengan akses penuh'
        }
    });

    const kasirRole = await prisma.role.upsert({
        where: { code: '0002' },
        update: {},
        create: {
            code: '0002',
            name: 'kasir',
            description: 'Kasir untuk transaksi penjualan'
        }
    });

    console.log('✅ Roles created');

    // Create Admin User
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    await prisma.user.upsert({
        where: { username: 'admin' },
        update: {},
        create: {
            username: 'admin',
            password: hashedPassword,
            fullName: 'Administrator',
            roleId: adminRole.id,
            isActive: true
        }
    });

    console.log('✅ Admin user created (username: admin, password: admin123)');

    // Create Categories
    const categories = await Promise.all([
        prisma.category.upsert({
            where: { code: '0001' },
            update: {},
            create: { code: '0001', name: 'Obat Bebas' }
        }),
        prisma.category.upsert({
            where: { code: '0002' },
            update: {},
            create: { code: '0002', name: 'Obat Keras' }
        }),
        prisma.category.upsert({
            where: { code: '0003' },
            update: {},
            create: { code: '0003', name: 'Alat Kesehatan' }
        })
    ]);

    console.log('✅ Categories created');

    // Create Brands
    const brands = await Promise.all([
        prisma.brand.upsert({
            where: { code: '0001' },
            update: {},
            create: { code: '0001', name: 'Kimia Farma' }
        }),
        prisma.brand.upsert({
            where: { code: '0002' },
            update: {},
            create: { code: '0002', name: 'Kalbe Farma' }
        }),
        prisma.brand.upsert({
            where: { code: '0003' },
            update: {},
            create: { code: '0003', name: 'Dexa Medica' }
        })
    ]);

    console.log('✅ Brands created');

    // Create Supplier
    await prisma.supplier.upsert({
        where: { code: '0001' },
        update: {},
        create: {
            code: '0001',
            name: 'PT Distributor Pharma',
            phone: '021-12345678',
            address: 'Jakarta Pusat'
        }
    });

    console.log('✅ Supplier created');

    // Create Customer
    await prisma.customer.upsert({
        where: { code: '0001' },
        update: {},
        create: {
            code: '0001',
            name: 'Customer Umum',
            phone: '081234567890',
            email: 'customer@example.com',
            address: 'Jakarta',
            status: 'active'
        }
    });

    console.log('✅ Customer created');

    // Create Sample Products (Manual SKU & Barcode)
    await prisma.product.createMany({
        data: [
            {
                sku: 'SKU000001',
                barcode: 'BRG000001',
                name: 'Paracetamol 500mg',
                buyPrice: 5000,
                sellPrice: 7500,
                stock: 0,
                minStock: 20,
                unit: 'strip',
                categoryId: categories[0].id,
                brandId: brands[0].id
            },
            {
                sku: 'SKU000002',
                barcode: 'BRG000002',
                name: 'Amoxicillin 500mg',
                buyPrice: 15000,
                sellPrice: 22000,
                stock: 0,
                minStock: 10,
                unit: 'strip',
                categoryId: categories[1].id,
                brandId: brands[1].id
            },
            {
                sku: 'SKU000003',
                barcode: 'BRG000003',
                name: 'Masker N95',
                buyPrice: 25000,
                sellPrice: 35000,
                stock: 0,
                minStock: 50,
                unit: 'box',
                categoryId: categories[2].id,
                brandId: brands[2].id
            }
        ],
        skipDuplicates: true
    });

    console.log('✅ Products created');

    // Create Expense Types
    await prisma.expenseType.createMany({
        data: [
            { name: 'Listrik' },
            { name: 'Sewa Bangunan' },
            { name: 'Gaji Karyawan' },
            { name: 'Operasional Toko' }
        ],
        skipDuplicates: true
    });

    console.log('✅ Expense types created');

    // Create Payment Methods
    await prisma.paymentMethod.createMany({
        data: [
            { name: 'Cash', type: 'cash' },
            { name: 'BCA', type: 'bank' },
            { name: 'Mandiri', type: 'bank' },
            { name: 'Debit Card', type: 'card' },
            { name: 'GoPay', type: 'ewallet' }
        ],
        skipDuplicates: true
    });

    console.log('✅ Payment methods created');

    console.log('🎉 Seeding completed!');
}

main()
    .catch((e) => {
        console.error('❌ Seeding failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });