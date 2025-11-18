import prisma from '../prisma.js';

class StockController {
    static async getCurrentStock(filters = {}) {
        const where = {};
        if (filters.categoryId) where.categoryId = parseInt(filters.categoryId);
        if (filters.brandId) where.brandId = parseInt(filters.brandId);

        return await prisma.product.findMany({
        where,
        select: {
            id: true,
            sku: true,
            name: true,
            stock: true,
            minStock: true,
            unit: true,
            buyPrice: true,
            price: true,
            category: { select: { name: true } },
            brand: { select: { name: true } },
        },
        orderBy: { name: 'asc' },
        });
    }

    static async getValuation() {
        const products = await prisma.product.findMany({
        select: {
            name: true,
            stock: true,
            buyPrice: true,
        },
        });

        const totalValue = products.reduce((sum, p) => {
        return sum + (p.stock * parseFloat(p.buyPrice));
        }, 0);

        return { products, totalValue };
    }

    static async stockIn(data, userId) {
        const movements = [];

        for (const item of data.items) {
        const product = await prisma.product.findUnique({
            where: { id: parseInt(item.productId) },
        });

        const movement = await prisma.stockMovement.create({
            data: {
            referenceNo: data.referenceNo,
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

        await prisma.product.update({
            where: { id: parseInt(item.productId) },
            data: { stock: { increment: parseInt(item.quantity) } },
        });

        movements.push(movement);
        }

        return movements;
    }

    static async stockOut(data, userId) {
        const movements = [];

        for (const item of data.items) {
        const product = await prisma.product.findUnique({
            where: { id: parseInt(item.productId) },
        });

        if (product.stock < parseInt(item.quantity)) {
            throw new Error(`Insufficient stock for ${product.name}`);
        }

        const movement = await prisma.stockMovement.create({
            data: {
            referenceNo: data.referenceNo,
            movementType: 'out',
            productId: parseInt(item.productId),
            quantity: -parseInt(item.quantity),
            stockBefore: product.stock,
            stockAfter: product.stock - parseInt(item.quantity),
            userId,
            notes: data.notes,
            },
        });

        await prisma.product.update({
            where: { id: parseInt(item.productId) },
            data: { stock: { decrement: parseInt(item.quantity) } },
        });

        movements.push(movement);
        }

        return movements;
    }

    static async adjustment(productId, newStock, userId, notes) {
        const product = await prisma.product.findUnique({
        where: { id: parseInt(productId) },
        });

        const diff = parseInt(newStock) - product.stock;

        await prisma.stockMovement.create({
        data: {
            referenceNo: `ADJ-${Date.now()}`,
            movementType: 'adjustment',
            productId: parseInt(productId),
            quantity: diff,
            stockBefore: product.stock,
            stockAfter: parseInt(newStock),
            userId,
            notes,
        },
        });

        return await prisma.product.update({
        where: { id: parseInt(productId) },
        data: { stock: parseInt(newStock) },
        });
    }
}

export default StockController;