import prisma from '../config/database.js';

export class SupplierRepository {
    async findAll({ skip, take, search }) {
        const where = {};

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } }
            ];
        }

        const [suppliers, total] = await Promise.all([
            prisma.supplier.findMany({
                where,
                skip,
                take,
                include: {
                    _count: {
                        select: { purchases: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.supplier.count({ where })
        ]);

        return { suppliers, total };
    }

    async findById(id) {
        return await prisma.supplier.findUnique({
            where: { id: parseInt(id) },
            include: {
                purchases: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        poNumber: true,
                        purchaseDate: true,
                        total: true,
                        status: true
                    }
                },
                _count: {
                    select: { purchases: true }
                }
            }
        });
    }

    async create(data) {
        return await prisma.supplier.create({ data });
    }

    async update(id, data) {
        return await prisma.supplier.update({
            where: { id: parseInt(id) },
            data
        });
    }

    async delete(id) {
        return await prisma.supplier.delete({
            where: { id: parseInt(id) }
        });
    }

    async findByCode(code) {
        return await prisma.supplier.findUnique({
            where: { code }
        });
    }
}