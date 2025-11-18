import prisma from '../config/database.js';

export class BrandRepository {
    async findAll() {
        return await prisma.brand.findMany({
            orderBy: { name: 'asc' },
            include: {
                _count: {
                    select: { products: true }
                }
            }
        });
    }

    async findById(id) {
        return await prisma.brand.findUnique({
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
        return await prisma.brand.create({ data });
    }

    async update(id, data) {
        return await prisma.brand.update({
            where: { id: parseInt(id) },
            data
        });
    }

    async delete(id) {
        return await prisma.brand.delete({
            where: { id: parseInt(id) }
        });
    }

    async findByCode(code) {
        return await prisma.brand.findUnique({
            where: { code }
        });
    }
}