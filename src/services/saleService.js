import { SaleRepository } from '../repositories/saleRepository.js';
import { ProductRepository } from '../repositories/productRepository.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';
import { helpers } from '../utils/helpers.js';
import prisma from '../config/database.js';

export class SaleService {
    constructor() {
        this.saleRepo = new SaleRepository();
        this.productRepo = new ProductRepository();
    }

    async getSales(filters) {
        const { page, pageSize, skip, take } = helpers.getPagination(
            filters.page,
            filters.pageSize
        );

        const { sales, total } = await this.saleRepo.findAll({
            skip,
            take,
            search: filters.search,
            customerId: filters.customerId,
            saleType: filters.saleType,
            status: filters.status,
            startDate: filters.startDate,
            endDate: filters.endDate
        });

        const enrichedSales = sales.map(sale => ({
            ...sale,
            itemCount: sale._count.items,
            remainingAmount: parseFloat(sale.total) - parseFloat(sale.amountPaid)
        }));

        return {
            sales: enrichedSales,
            pagination: { page, pageSize, total }
        };
    }

    async getSaleById(id) {
        const sale = await this.saleRepo.findById(id);
        
        if (!sale) {
            throw new NotFoundError('Sale');
        }

        return {
            ...sale,
            remainingAmount: parseFloat(sale.total) - parseFloat(sale.amountPaid)
        };
    }

    async createRetailSale(data, userId) {
        // Validate products and stock
        for (const item of data.items) {
            const product = await this.productRepo.findById(item.productId);
            
            if (!product) {
                throw new NotFoundError(`Product dengan ID ${item.productId}`);
            }

            if (product.stock < item.quantity) {
                throw new BadRequestError(
                    `Stok ${product.name} tidak mencukupi. Tersedia: ${product.stock}`
                );
            }
        }

        const invoiceNo = helpers.generateInvoiceNumber();

        const subtotal = data.items.reduce(
            (sum, item) => sum + (item.quantity * item.sellPrice), 
            0
        );
        const discount = data.discount || 0;
        const tax = data.tax || 0;
        const total = subtotal - discount + tax;

        if (parseFloat(data.amountPaid) < total) {
            throw new BadRequestError(
                `Jumlah bayar kurang. Total: Rp ${total}, Dibayar: Rp ${data.amountPaid}`
            );
        }

        const change = parseFloat(data.amountPaid) - total;

        return await prisma.$transaction(async (tx) => {
            const sale = await tx.sale.create({
                data: {
                    invoiceNo,
                    saleDate: data.saleDate || new Date(),
                    saleType: 'retail',
                    subtotal,
                    discount,
                    tax,
                    total,
                    amountPaid: data.amountPaid,
                    change,
                    status: 'paid',
                    paymentMethod: data.paymentMethod,
                    notes: data.notes,
                    userId,
                    items: {
                        create: data.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            sellPrice: item.sellPrice,
                            subtotal: item.quantity * item.sellPrice
                        }))
                    }
                },
                include: {
                    items: {
                        include: { product: true }
                    }
                }
            });

            // Update stock and create stock movements
            for (const item of data.items) {
                const product = await tx.product.findUnique({
                    where: { id: item.productId }
                });

                await tx.product.update({
                    where: { id: item.productId },
                    data: { stock: { decrement: item.quantity } }
                });

                await tx.stockMovement.create({
                    data: {
                        productId: item.productId,
                        movementType: 'out',
                        quantity: item.quantity,
                        stockBefore: product.stock,
                        stockAfter: product.stock - item.quantity,
                        reference: invoiceNo,
                        notes: 'Penjualan Retail',
                        userId
                    }
                });
            }

            return sale;
        });
    }

    async createInvoiceSale(data, userId) {
        // Validate customer
        const customer = await prisma.customer.findUnique({
            where: { id: data.customerId }
        });

        if (!customer) {
            throw new NotFoundError('Customer');
        }

        // Validate products and stock
        for (const item of data.items) {
            const product = await this.productRepo.findById(item.productId);
            
            if (!product) {
                throw new NotFoundError(`Product dengan ID ${item.productId}`);
            }

            if (product.stock < item.quantity) {
                throw new BadRequestError(
                    `Stok ${product.name} tidak mencukupi. Tersedia: ${product.stock}`
                );
            }
        }

        if (!data.invoiceNo) {
            data.invoiceNo = helpers.generateInvoiceNumber();
        }

        const existing = await this.saleRepo.findByInvoiceNo(data.invoiceNo);
        if (existing) {
            throw new BadRequestError('Nomor invoice sudah digunakan');
        }

        const subtotal = data.items.reduce(
            (sum, item) => sum + (item.quantity * item.sellPrice), 
            0
        );
        const discount = data.discount || 0;
        const tax = data.tax || 0;
        const total = subtotal - discount + tax;

        return await prisma.$transaction(async (tx) => {
            const sale = await tx.sale.create({
                data: {
                    invoiceNo: data.invoiceNo,
                    saleDate: data.saleDate || new Date(),
                    saleType: 'invoice',
                    customerId: data.customerId,
                    subtotal,
                    discount,
                    tax,
                    total,
                    amountPaid: 0,
                    change: 0,
                    status: 'pending',
                    notes: data.notes,
                    userId,
                    items: {
                        create: data.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            sellPrice: item.sellPrice,
                            subtotal: item.quantity * item.sellPrice
                        }))
                    }
                },
                include: {
                    customer: true,
                    items: {
                        include: { product: true }
                    }
                }
            });

            // Update stock and create stock movements
            for (const item of data.items) {
                const product = await tx.product.findUnique({
                    where: { id: item.productId }
                });

                await tx.product.update({
                    where: { id: item.productId },
                    data: { stock: { decrement: item.quantity } }
                });

                await tx.stockMovement.create({
                    data: {
                        productId: item.productId,
                        movementType: 'out',
                        quantity: item.quantity,
                        stockBefore: product.stock,
                        stockAfter: product.stock - item.quantity,
                        reference: data.invoiceNo,
                        notes: `Penjualan Invoice - ${customer.name}`,
                        userId
                    }
                });
            }

            return sale;
        });
    }

    async addPayment(id, paymentData) {
        const sale = await this.saleRepo.findById(id);
        
        if (!sale) {
            throw new NotFoundError('Sale');
        }

        if (sale.status === 'paid') {
            throw new BadRequestError('Penjualan sudah lunas');
        }

        const remaining = parseFloat(sale.total) - parseFloat(sale.amountPaid);

        if (parseFloat(paymentData.amount) > remaining) {
            throw new BadRequestError(
                `Jumlah pembayaran melebihi sisa tagihan (Rp ${remaining})`
            );
        }

        const newAmountPaid = parseFloat(sale.amountPaid) + parseFloat(paymentData.amount);
        const newStatus = newAmountPaid >= parseFloat(sale.total) ? 'paid' : 'pending';

        return await this.saleRepo.update(id, {
            amountPaid: newAmountPaid,
            status: newStatus
        });
    }

    async returnSale(id, returnData, userId) {
        const sale = await this.saleRepo.findById(id);
        
        if (!sale) {
            throw new NotFoundError('Sale');
        }

        return await prisma.$transaction(async (tx) => {
            for (const returnItem of returnData.items) {
                const saleItem = sale.items.find(
                    item => item.id === returnItem.itemId
                );

                if (!saleItem) {
                    throw new NotFoundError(`Item dengan ID ${returnItem.itemId}`);
                }

                if (returnItem.quantityReturn > saleItem.quantity) {
                    throw new BadRequestError(
                        `Jumlah retur melebihi jumlah pembelian (Max: ${saleItem.quantity})`
                    );
                }

                const product = await tx.product.findUnique({
                    where: { id: saleItem.productId }
                });

                // Return stock
                await tx.product.update({
                    where: { id: saleItem.productId },
                    data: { stock: { increment: returnItem.quantityReturn } }
                });

                // Create stock movement for return
                await tx.stockMovement.create({
                    data: {
                        productId: saleItem.productId,
                        movementType: 'return',
                        quantity: returnItem.quantityReturn,
                        stockBefore: product.stock,
                        stockAfter: product.stock + returnItem.quantityReturn,
                        reference: sale.invoiceNo,
                        notes: `Retur Penjualan - ${returnItem.reason}`,
                        userId
                    }
                });
            }

            return sale;
        });
    }

    async cancelSale(id, userId) {
        const sale = await this.saleRepo.findById(id);
        
        if (!sale) {
            throw new NotFoundError('Sale');
        }

        if (sale.status === 'cancelled') {
            throw new BadRequestError('Penjualan sudah dibatalkan');
        }

        if (sale.status === 'paid' && sale.saleType === 'retail') {
            throw new BadRequestError(
                'Penjualan retail yang sudah dibayar tidak bisa dibatalkan. Gunakan fitur retur.'
            );
        }

        return await prisma.$transaction(async (tx) => {
            // Return all stock
            for (const item of sale.items) {
                const product = await tx.product.findUnique({
                    where: { id: item.productId }
                });

                await tx.product.update({
                    where: { id: item.productId },
                    data: { stock: { increment: item.quantity } }
                });

                await tx.stockMovement.create({
                    data: {
                        productId: item.productId,
                        movementType: 'return',
                        quantity: item.quantity,
                        stockBefore: product.stock,
                        stockAfter: product.stock + item.quantity,
                        reference: sale.invoiceNo,
                        notes: 'Pembatalan Penjualan',
                        userId
                    }
                });
            }

            return await tx.sale.update({
                where: { id: parseInt(id) },
                data: { status: 'cancelled' },
                include: {
                    customer: true,
                    items: {
                        include: { product: true }
                    }
                }
            });
        });
    }

    async deleteSale(id) {
        const sale = await this.saleRepo.findById(id);
        
        if (!sale) {
            throw new NotFoundError('Sale');
        }

        if (sale.status === 'paid') {
            throw new BadRequestError(
                'Tidak dapat menghapus penjualan yang sudah dibayar'
            );
        }

        return await this.saleRepo.delete(id);
    }

    async getReceivables() {
        const sales = await this.saleRepo.getReceivables();

        return sales.map(sale => ({
            ...sale,
            remainingAmount: parseFloat(sale.total) - parseFloat(sale.amountPaid)
        }));
    }

    async getBestSellingProducts(limit = 10, startDate, endDate) {
        return await this.saleRepo.getBestSellingProducts(limit, startDate, endDate);
    }

    async getSalesReport(startDate, endDate) {
        const sales = await this.saleRepo.getSalesByDateRange(startDate, endDate);

        const totalSales = sales.length;
        const totalRevenue = sales.reduce(
            (sum, s) => sum + parseFloat(s.total), 
            0
        );
        const totalPaid = sales.reduce(
            (sum, s) => sum + parseFloat(s.amountPaid), 
            0
        );
        const totalReceivable = totalRevenue - totalPaid;

        // Calculate profit (simplified)
        const totalCost = sales.reduce((sum, sale) => {
            const cost = sale.items.reduce((itemSum, item) => {
                return itemSum + (parseFloat(item.product.buyPrice) * item.quantity);
            }, 0);
            return sum + cost;
        }, 0);

        const totalProfit = totalRevenue - totalCost;

        return {
            sales,
            summary: {
                totalSales,
                totalRevenue,
                totalPaid,
                totalReceivable,
                totalCost,
                totalProfit,
                profitMargin: totalRevenue > 0 
                    ? ((totalProfit / totalRevenue) * 100).toFixed(2) 
                    : 0
            }
        };
    }
}