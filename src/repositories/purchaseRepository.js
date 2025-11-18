import prisma from '../config/database.js';

export class PurchaseRepository {
    async findAll({ skip, take, search, supplierId, status, startDate, endDate }) {
        const where = {};

        if (search) {
            where.OR = [
                { poNumber: { contains: search, mode: 'insensitive' } },
                { supplier: { name: { contains: search, mode: 'insensitive' } } }
            ];
        }

        if (supplierId) {
            where.supplierId = parseInt(supplierId);
        }

        if (status) {
            where.status = status;
        }

        if (startDate || endDate) {
            where.purchaseDate = {};
            if (startDate) where.purchaseDate.gte = new Date(startDate);
            if (endDate) where.purchaseDate.lte = new Date(endDate);
        }

        const [purchases, total] = await Promise.all([
            prisma.purchase.findMany({
                where,
                skip,
                take,
                include: {
                    supplier: {
                        select: { id: true, code: true, name: true, phone: true }
                    },
                    user: {
                        select: { id: true, username: true, fullName: true }
                    },
                    items: {
                        include: {
                            product: {
                                select: { id: true, sku: true, name: true, unit: true }
                            }
                        }
                    },
                    payments: true,
                    _count: {
                        select: { items: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.purchase.count({ where })
        ]);

        return { purchases, total };
    }

    async findById(id) {
        return await prisma.purchase.findUnique({
            where: { id: parseInt(id) },
            include: {
                supplier: true,
                user: {
                    select: { id: true, username: true, fullName: true }
                },
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                sku: true,
                                barcode: true,
                                name: true,
                                unit: true,
                                stock: true
                            }
                        }
                    }
                },
                payments: {
                    orderBy: { createdAt: 'desc' }
                }
            }
        });
    }

    async findByPONumber(poNumber) {
        return await prisma.purchase.findUnique({
            where: { poNumber },
            include: {
                supplier: true,
                items: {
                    include: { product: true }
                }
            }
        });
    }

    async create(data) {
        return await prisma.purchase.create({
            data,
            include: {
                supplier: true,
                items: {
                    include: { product: true }
                }
            }
        });
    }

    async update(id, data) {
        return await prisma.purchase.update({
            where: { id: parseInt(id) },
            data,
            include: {
                supplier: true,
                items: {
                    include: { product: true }
                }
            }
        });
    }

    async delete(id) {
        return await prisma.purchase.delete({
            where: { id: parseInt(id) }
        });
    }

    async getSupplierRecap(supplierId, startDate, endDate) {
        const where = { supplierId: parseInt(supplierId) };
        
        if (startDate || endDate) {
            where.purchaseDate = {};
            if (startDate) where.purchaseDate.gte = new Date(startDate);
            if (endDate) where.purchaseDate.lte = new Date(endDate);
        }

        return await prisma.purchase.findMany({
            where,
            include: {
                items: true,
                payments: true
            },
            orderBy: { purchaseDate: 'desc' }
        });
    }

    async getDebtPurchases() {
        return await prisma.purchase.findMany({
            where: {
                status: { in: ['pending', 'debt'] }
            },
            include: {
                supplier: {
                    select: { id: true, code: true, name: true }
                },
                payments: true
            },
            orderBy: { dueDate: 'asc' }
        });
    }
}