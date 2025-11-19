import prisma from '../prisma.js';

class StockController {
    static async getCurrentStock(filters = {}) {
        const where = {};
        if (filters.categoryId) where.categoryId = parseInt(filters.categoryId);
        if (filters.brandId) where.brandId = parseInt(filters.brandId);

        return await prisma.product.findMany({
            where,
            select: {
                id: true, sku: true, name: true, stock: true,
                minStock: true, unit: true, buyPrice: true, price: true,
                category: { select: { name: true } },
                brand: { select: { name: true } },
            },
            orderBy: { name: 'asc' },
        });
    }

    static async getValuation() {
        const products = await prisma.product.findMany({
            select: { stock: true, buyPrice: true },
        });
        const totalValue = products.reduce((sum, p) => sum + (p.stock * parseFloat(p.buyPrice)), 0);
        return { totalValue };
    }

    static async getMovements(req, res) {
        return []; // Implementasi list movement global bisa ditambahkan di sini
    }

    static async stockIn(data, userId) {
        return await prisma.$transaction(async (tx) => {
            const movements = [];
            for (const item of data.items) {
                const product = await tx.product.findUnique({ where: { id: parseInt(item.productId) } });
                if (!product) throw new Error(`Product ${item.productId} not found`);

                const movement = await tx.stockMovement.create({
                    data: {
                        referenceNo: data.referenceNo || `IN-${Date.now()}`,
                        movementType: 'in',
                        productId: parseInt(item.productId),
                        quantity: parseInt(item.quantity),
                        stockBefore: product.stock,
                        stockAfter: product.stock + parseInt(item.quantity),
                        supplierId: data.supplierId ? parseInt(data.supplierId) : null,
                        userId,
                        notes: data.notes,
                    },
                });

                await tx.product.update({
                    where: { id: parseInt(item.productId) },
                    data: { stock: { increment: parseInt(item.quantity) } },
                });
                movements.push(movement);
            }
            return movements;
        });
    }

    static async stockOut(data, userId) {
        return await prisma.$transaction(async (tx) => {
            const movements = [];
            for (const item of data.items) {
                const product = await tx.product.findUnique({ where: { id: parseInt(item.productId) } });
                if (!product) throw new Error(`Product ${item.productId} not found`);
                
                if (product.stock < parseInt(item.quantity)) {
                    throw new Error(`Stok tidak cukup untuk ${product.name}`);
                }

                const movement = await tx.stockMovement.create({
                    data: {
                        referenceNo: data.referenceNo || `OUT-${Date.now()}`,
                        movementType: 'out',
                        productId: parseInt(item.productId),
                        quantity: -parseInt(item.quantity),
                        stockBefore: product.stock,
                        stockAfter: product.stock - parseInt(item.quantity),
                        userId,
                        notes: data.notes,
                    },
                });

                await tx.product.update({
                    where: { id: parseInt(item.productId) },
                    data: { stock: { decrement: parseInt(item.quantity) } },
                });
                movements.push(movement);
            }
            return movements;
        });
    }

    static async adjustment(productId, newStock, userId, notes) {
        return await prisma.$transaction(async (tx) => {
            const product = await tx.product.findUnique({ where: { id: parseInt(productId) } });
            if (!product) throw new Error('Product not found');

            const diff = parseInt(newStock) - product.stock;
            if (diff === 0) return product;

            await tx.stockMovement.create({
                data: {
                    referenceNo: `ADJ-${Date.now()}`,
                    movementType: 'adjustment',
                    productId: parseInt(productId),
                    quantity: diff,
                    stockBefore: product.stock,
                    stockAfter: parseInt(newStock),
                    userId,
                    notes: notes || 'Stock Opname',
                },
            });

            return await tx.product.update({
                where: { id: parseInt(productId) },
                data: { stock: parseInt(newStock) },
            });
        });
    }
}

export default StockController;