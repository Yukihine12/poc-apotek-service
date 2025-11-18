import prisma from '../config/database.js';

export class CustomerRepository {
    async findAll({ skip, take, search, status }) {
        const where = {};

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } }
            ];
        }

        if (status) {
            where.status = status;
        }

        const [customers, total] = await Promise.all([
            prisma.customer.findMany({
                where,
                skip,
                take,
                include: {
                    _count: {
                        select: { sales: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.customer.count({ where })
        ]);

        return { customers, total };
    }

    async findById(id) {
        return await prisma.customer.findUnique({
            where: { id: parseInt(id) },
            include: {
                sales: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        invoiceNo: true,
                        saleDate: true,
                        total: true,
                        status: true
                    }
                },
                _count: {
                    select: { sales: true }
                }
            }
        });
    }

    async create(data) {
        return await prisma.customer.create({ data });
    }

    async update(id, data) {
        return await prisma.customer.update({
            where: { id: parseInt(id) },
            data
        });
    }

    async delete(id) {
        return await prisma.customer.delete({
            where: { id: parseInt(id) }
        });
    }

    async findByCode(code) {
        return await prisma.customer.findUnique({
            where: { code }
        });
    }
}