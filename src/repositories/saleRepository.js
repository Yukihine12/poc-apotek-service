import prisma from '../config/database.js';

export class SaleRepository {
    async findAll({ skip, take, search, customerId, saleType, status, startDate, endDate }) {
        const where = {};

        if (search) {
            where.OR = [
                { invoiceNo: { contains: search, mode: 'insensitive' } },
                { customer: { name: { contains: search, mode: 'insensitive' } } }
            ];
        }

        if (customerId) {
            where.customerId = parseInt(customerId);
        }

        if (saleType) {
            where.saleType = saleType;
        }

        if (status) {
            where.status = status;
        }

        if (startDate || endDate) {
            where.saleDate = {};
            if (startDate) where.saleDate.gte = new Date(startDate);
            if (endDate) where.saleDate.lte = new Date(endDate);
        }

        const [sales, total] = await Promise.all([
            prisma.sale.findMany({
                where,
                skip,
                take,
                include: {
                    customer: {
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
                    _count: {
                        select: { items: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.sale.count({ where })
        ]);

        return { sales, total };
    }

    async findById(id) {
        return await prisma.sale.findUnique({
            where: { id: parseInt(id) },
            include: {
                customer: true,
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
                                stock: true,
                                buyPrice: true
                            }
                        }
                    }
                }
            }
        });
    }

    async findByInvoiceNo(invoiceNo) {
        return await prisma.sale.findUnique({
            where: { invoiceNo },
            include: {
                customer: true,
                items: {
                    include: { product: true }
                }
            }
        });
    }

    async create(data) {
        return await prisma.sale.create({
            data,
            include: {
                customer: true,
                items: {
                    include: { product: true }
                }
            }
        });
    }

    async update(id, data) {
        return await prisma.sale.update({
            where: { id: parseInt(id) },
            data,
            include: {
                customer: true,
                items: {
                    include: { product: true }
                }
            }
        });
    }

    async delete(id) {
        return await prisma.sale.delete({
            where: { id: parseInt(id) }
        });
    }

    async getSalesByDateRange(startDate, endDate, saleType = null) {
        const where = {
            saleDate: {
                gte: new Date(startDate),
                lte: new Date(endDate)
            }
        };

        if (saleType) {
            where.saleType = saleType;
        }

        return await prisma.sale.findMany({
            where,
            include: {
                items: {
                    include: { product: true }
                },
                customer: true
            },
            orderBy: { saleDate: 'desc' }
        });
    }

    async getReceivables() {
        return await prisma.sale.findMany({
            where: {
                status: 'pending',
                saleType: 'invoice'
            },
            include: {
                customer: {
                    select: { id: true, code: true, name: true, phone: true }
                }
            },
            orderBy: { saleDate: 'asc' }
        });
    }

    async getBestSellingProducts(limit = 10, startDate = null, endDate = null) {
        const where = { status: 'paid' };
        
        if (startDate || endDate) {
            where.saleDate = {};
            if (startDate) where.saleDate.gte = new Date(startDate);
            if (endDate) where.saleDate.lte = new Date(endDate);
        }

        const sales = await prisma.sale.findMany({
            where,
            include: {
                items: {
                    include: {
                        product: {
                            select: { id: true, sku: true, name: true, unit: true }
                        }
                    }
                }
            }
        });

        // Aggregate products
        const productMap = new Map();

        sales.forEach(sale => {
            sale.items.forEach(item => {
                const productId = item.productId;
                if (productMap.has(productId)) {
                    const existing = productMap.get(productId);
                    existing.quantity += item.quantity;
                    existing.revenue += parseFloat(item.subtotal);
                } else {
                    productMap.set(productId, {
                        product: item.product,
                        quantity: item.quantity,
                        revenue: parseFloat(item.subtotal)
                    });
                }
            });
        });

        return Array.from(productMap.values())
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, limit);
    }
}