import prisma from '../prisma.js';

class SaleController {
    static async getAll(filters = {}) {
        const { saleType, status, startDate, endDate } = filters;
        const where = {};

        if (saleType) where.saleType = saleType;
        if (status) where.status = status;
        if (startDate && endDate) {
        where.saleDate = {
            gte: new Date(startDate),
            lte: new Date(endDate),
        };
        }

        return await prisma.sale.findMany({
        where,
        orderBy: { saleDate: 'desc' },
        include: {
            customer: true,
            user: { select: { fullName: true } },
            items: { include: { product: true } },
        },
        });
    }

    static async getById(id) {
        const sale = await prisma.sale.findUnique({
        where: { id: parseInt(id) },
        include: {
            customer: true,
            user: true,
            paymentMethod: true,
            items: { include: { product: true } },
            returns: { include: { items: true } },
            payments: true,
        },
        });
        if (!sale) throw new Error('Sale not found');
        return sale;
    }

    static async createRetail(data, userId) {
        const invoiceNo = await this.generateInvoiceNumber('retail');

        // Calculate totals
        let subtotal = 0;
        for (const item of data.items) {
        item.subtotal = item.quantity * item.price - (item.discount || 0);
        subtotal += item.subtotal;
        }

        const discount = parseFloat(data.discount || 0);
        const tax = parseFloat(data.tax || 0);
        const total = subtotal - discount + tax;

        const sale = await prisma.$transaction(async (tx) => {
        // Create sale
        const newSale = await tx.sale.create({
            data: {
            invoiceNo,
            saleType: 'retail',
            saleDate: new Date(),
            status: 'paid',
            customerId: data.customerId ? parseInt(data.customerId) : null,
            userId,
            subtotal,
            discount,
            tax,
            total,
            paymentMethodId: parseInt(data.paymentMethodId),
            cashReceived: parseFloat(data.cashReceived || total),
            change: parseFloat(data.cashReceived || total) - total,
            notes: data.notes,
            items: {
                create: data.items.map((item) => ({
                productId: parseInt(item.productId),
                quantity: parseInt(item.quantity),
                price: parseFloat(item.price),
                discount: parseFloat(item.discount || 0),
                subtotal: item.subtotal,
                })),
            },
            },
            include: { items: true },
        });

        // Update stock dan create movements
        for (const item of data.items) {
            const product = await tx.product.findUnique({
            where: { id: parseInt(item.productId) },
            });

            await tx.stockMovement.create({
            data: {
                referenceNo: invoiceNo,
                movementType: 'out',
                productId: parseInt(item.productId),
                quantity: -parseInt(item.quantity),
                stockBefore: product.stock,
                stockAfter: product.stock - parseInt(item.quantity),
                userId,
                notes: `Sale ${invoiceNo}`,
            },
            });

            await tx.product.update({
            where: { id: parseInt(item.productId) },
            data: { stock: { decrement: parseInt(item.quantity) } },
            });
        }

        return newSale;
        });

        return sale;
    }

    static async createInvoice(data, userId) {
        const invoiceNo = await this.generateInvoiceNumber('invoice');

        let subtotal = 0;
        for (const item of data.items) {
        item.subtotal = item.quantity * item.price - (item.discount || 0);
        subtotal += item.subtotal;
        }

        const discount = parseFloat(data.discount || 0);
        const tax = parseFloat(data.tax || 0);
        const total = subtotal - discount + tax;

        const sale = await prisma.$transaction(async (tx) => {
        const newSale = await tx.sale.create({
            data: {
            invoiceNo,
            saleType: 'invoice',
            saleDate: new Date(),
            dueDate: data.dueDate ? new Date(data.dueDate) : null,
            status: 'pending',
            customerId: parseInt(data.customerId),
            userId,
            subtotal,
            discount,
            tax,
            total,
            notes: data.notes,
            items: {
                create: data.items.map((item) => ({
                productId: parseInt(item.productId),
                quantity: parseInt(item.quantity),
                price: parseFloat(item.price),
                discount: parseFloat(item.discount || 0),
                subtotal: item.subtotal,
                })),
            },
            },
            include: { items: true },
        });

        // Update stock
        for (const item of data.items) {
            const product = await tx.product.findUnique({
            where: { id: parseInt(item.productId) },
            });

            await tx.stockMovement.create({
            data: {
                referenceNo: invoiceNo,
                movementType: 'out',
                productId: parseInt(item.productId),
                quantity: -parseInt(item.quantity),
                stockBefore: product.stock,
                stockAfter: product.stock - parseInt(item.quantity),
                userId,
                notes: `Invoice ${invoiceNo}`,
            },
            });

            await tx.product.update({
            where: { id: parseInt(item.productId) },
            data: { stock: { decrement: parseInt(item.quantity) } },
            });
        }

        return newSale;
        });

        return sale;
    }

    static async payInvoice(id, paymentData) {
        const sale = await this.getById(id);

        if (sale.status === 'paid') {
        throw new Error('Invoice already paid');
        }

        await prisma.payment.create({
        data: {
            paymentFor: 'sale',
            saleId: parseInt(id),
            amount: parseFloat(sale.total),
            paymentMethodId: parseInt(paymentData.paymentMethodId),
            referenceNo: paymentData.referenceNo,
            notes: paymentData.notes,
        },
        });

        return await prisma.sale.update({
        where: { id: parseInt(id) },
        data: {
            status: 'paid',
            paymentMethodId: parseInt(paymentData.paymentMethodId),
        },
        });
    }

    static async createReturn(saleId, items, userId) {
        const sale = await this.getById(saleId);

        const saleReturn = await prisma.$transaction(async (tx) => {
        const newReturn = await tx.saleReturn.create({
            data: {
            saleId: parseInt(saleId),
            returnDate: new Date(),
            items: {
                create: items.map((item) => ({
                productId: parseInt(item.productId),
                quantity: parseInt(item.quantity),
                reason: item.reason,
                })),
            },
            },
            include: { items: true },
        });

        // Return stock
        for (const item of items) {
            const product = await tx.product.findUnique({
            where: { id: parseInt(item.productId) },
            });

            await tx.stockMovement.create({
            data: {
                referenceNo: `RTN-${sale.invoiceNo}`,
                movementType: 'return',
                productId: parseInt(item.productId),
                quantity: parseInt(item.quantity),
                stockBefore: product.stock,
                stockAfter: product.stock + parseInt(item.quantity),
                userId,
                notes: `Return from ${sale.invoiceNo}`,
            },
            });

            await tx.product.update({
            where: { id: parseInt(item.productId) },
            data: { stock: { increment: parseInt(item.quantity) } },
            });
        }

        return newReturn;
        });

        return saleReturn;
    }

    static async generateInvoiceNumber(type) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');

        const count = await prisma.sale.count({
        where: {
            saleType: type,
            createdAt: {
            gte: new Date(today.setHours(0, 0, 0, 0)),
            },
        },
        });

        const prefix = type === 'retail' ? 'RTL' : 'INV';
        const sequence = String(count + 1).padStart(4, '0');

        return `${prefix}${year}${month}${day}${sequence}`;
    }
}
export default SaleController;