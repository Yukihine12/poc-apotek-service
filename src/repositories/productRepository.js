import prisma from '../config/database.js';

export class ProductRepository {
    async findAll({ skip, take, search, categoryId, brandId, lowStock }) {
        const where = {};

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } },
                { barcode: { contains: search, mode: 'insensitive' } }
            ];
        }

        if (categoryId) {
            where.categoryId = parseInt(categoryId);
        }

        if (brandId) {
            where.brandId = parseInt(brandId);
        }

        if (lowStock === 'true') {
            where.stock = { lte: prisma.raw('min_stock') };
        }

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                skip,
                take,
                include: {
                    category: {
                        select: { id: true, code: true, name: true }
                    },
                    brand: {
                        select: { id: true, code: true, name: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.product.count({ where })
        ]);

        return { products, total };
    }

    async findById(id) {
        return await prisma.product.findUnique({
            where: { id: parseInt(id) },
            include: {
                category: true,
                brand: true,
                stockMovements: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    include: {
                        user: {
                            select: { id: true, username: true, fullName: true }
                        }
                    }
                }
            }
        });
    }

    async findBySku(sku) {
        return await prisma.product.findUnique({
            where: { sku },
            include: {
                category: true,
                brand: true
            }
        });
    }

    async findByBarcode(barcode) {
        return await prisma.product.findUnique({
            where: { barcode },
            include: {
                category: true,
                brand: true
            }
        });
    }

    async create(data) {
        return await prisma.product.create({
            data,
            include: {
                category: true,
                brand: true
            }
        });
    }

    async update(id, data) {
        return await prisma.product.update({
            where: { id: parseInt(id) },
            data,
            include: {
                category: true,
                brand: true
            }
        });
    }

    async delete(id) {
        return await prisma.product.delete({
            where: { id: parseInt(id) }
        });
    }

    async findLowStock() {
        return await prisma.product.findMany({
            where: {
                stock: {
                    lte: prisma.raw('"minStock"')
                }
            },
            include: {
                category: { select: { name: true } },
                brand: { select: { name: true } }
            },
            orderBy: { stock: 'asc' }
        });
    }

    async findExpired(daysAhead = 30) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + daysAhead);

        return await prisma.product.findMany({
            where: {
                expiredAt: {
                    lte: futureDate,
                    gte: new Date()
                }
            },
            include: {
                category: true,
                brand: true
            },
            orderBy: { expiredAt: 'asc' }
        });
    }

    async updateStock(id, quantity, operation = 'add') {
        const product = await this.findById(id);
        
        const newStock = operation === 'add' 
            ? product.stock + quantity 
            : product.stock - quantity;

        return await prisma.product.update({
            where: { id: parseInt(id) },
            data: { stock: newStock }
        });
    }

    async bulkUpdateStock(updates) {
        return await prisma.$transaction(
            updates.map(({ id, quantity, operation }) =>
                prisma.product.update({
                    where: { id },
                    data: {
                        stock: operation === 'add'
                            ? { increment: quantity }
                            : { decrement: quantity }
                    }
                })
            )
        );
    }
}