import prisma from '../config/database.js';

export class CategoryRepository {
    async findAll() {
        return await prisma.category.findMany({
            orderBy: { name: 'asc' },
            include: {
                _count: {
                    select: { products: true }
                }
            }
        });
    }

    async findById(id) {
        return await prisma.category.findUnique({
            where: { id: parseInt(id) },
            include: {
                products: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        sku: true,
                        name: true,
                        stock: true,
                        sellPrice: true
                    }
                },
                _count: {
                    select: { products: true }
                }
            }
        });
    }

    async create(data) {
        return await prisma.category.create({ data });
    }

    async update(id, data) {
        return await prisma.category.update({
            where: { id: parseInt(id) },
            data
        });
    }

    async delete(id) {
        return await prisma.category.delete({
            where: { id: parseInt(id) }
        });
    }

    async findByCode(code) {
        return await prisma.category.findUnique({
            where: { code }
        });
    }
}