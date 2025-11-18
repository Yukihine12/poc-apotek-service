import { PurchaseRepository } from '../repositories/purchaseRepository.js';
import { ProductRepository } from '../repositories/productRepository.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';
import { helpers } from '../utils/helpers.js';
import prisma from '../config/database.js';

export class PurchaseService {
    constructor() {
        this.purchaseRepo = new PurchaseRepository();
        this.productRepo = new ProductRepository();
    }

    async getPurchases(filters) {
        const { page, pageSize, skip, take } = helpers.getPagination(
            filters.page,
            filters.pageSize
        );

        const { purchases, total } = await this.purchaseRepo.findAll({
            skip,
            take,
            search: filters.search,
            supplierId: filters.supplierId,
            status: filters.status,
            startDate: filters.startDate,
            endDate: filters.endDate
        });

        const enrichedPurchases = purchases.map(purchase => {
            const totalPaid = purchase.payments.reduce(
                (sum, p) => sum + parseFloat(p.amount), 
                0
            );
            const remaining = parseFloat(purchase.total) - totalPaid;

            return {
                ...purchase,
                totalPaid,
                remaining,
                isPaid: remaining <= 0,
                itemCount: purchase._count.items
            };
        });

        return {
            purchases: enrichedPurchases,
            pagination: { page, pageSize, total }
        };
    }

    async getPurchaseById(id) {
        const purchase = await this.purchaseRepo.findById(id);
        
        if (!purchase) {
            throw new NotFoundError('Purchase');
        }

        const totalPaid = purchase.payments.reduce(
            (sum, p) => sum + parseFloat(p.amount), 
            0
        );
        const remaining = parseFloat(purchase.total) - totalPaid;

        return {
            ...purchase,
            totalPaid,
            remaining,
            isPaid: remaining <= 0
        };
    }

    async createPurchase(data, userId) {
        if (!data.poNumber) {
            data.poNumber = helpers.generatePONumber();
        }

        const existing = await this.purchaseRepo.findByPONumber(data.poNumber);
        if (existing) {
            throw new BadRequestError('Nomor PO sudah digunakan');
        }

        for (const item of data.items) {
            const product = await this.productRepo.findById(item.productId);
            if (!product) {
                throw new NotFoundError(`Product dengan ID ${item.productId}`);
            }
        }

        const subtotal = data.items.reduce(
            (sum, item) => sum + (item.quantity * item.buyPrice), 
            0
        );
        const total = subtotal + (data.otherCost || 0);

        return await prisma.$transaction(async (tx) => {
            const purchase = await tx.purchase.create({
                data: {
                    poNumber: data.poNumber,
                    purchaseDate: data.purchaseDate || new Date(),
                    dueDate: data.dueDate,
                    supplierId: data.supplierId,
                    subtotal,
                    otherCost: data.otherCost || 0,
                    total,
                    status: 'pending',
                    notes: data.notes,
                    userId,
                    items: {
                        create: data.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            buyPrice: item.buyPrice,
                            subtotal: item.quantity * item.buyPrice
                        }))
                    }
                },
                include: {
                    supplier: true,
                    items: {
                        include: { product: true }
                    }
                }
            });

            return purchase;
        });
    }

    async receivePurchase(id, receiveData, userId) {
        const purchase = await this.purchaseRepo.findById(id);
        
        if (!purchase) {
            throw new NotFoundError('Purchase');
        }

        if (purchase.status === 'received') {
            throw new BadRequestError('Pembelian sudah pernah diterima');
        }

        return await prisma.$transaction(async (tx) => {
            for (const receiveItem of receiveData.items) {
                const purchaseItem = purchase.items.find(
                    item => item.id === receiveItem.itemId
                );

                if (!purchaseItem) {
                    throw new NotFoundError(`Item dengan ID ${receiveItem.itemId}`);
                }

                const product = await tx.product.findUnique({
                    where: { id: purchaseItem.productId }
                });

                await tx.product.update({
                    where: { id: purchaseItem.productId },
                    data: {
                        stock: { increment: receiveItem.quantityReceived },
                        buyPrice: purchaseItem.buyPrice
                    }
                });

                await tx.stockMovement.create({
                    data: {
                        productId: purchaseItem.productId,
                        movementType: 'in',
                        quantity: receiveItem.quantityReceived,
                        stockBefore: product.stock,
                        stockAfter: product.stock + receiveItem.quantityReceived,
                        reference: purchase.poNumber,
                        notes: `Pembelian dari ${purchase.supplier.name}`,
                        userId
                    }
                });
            }

            const updatedPurchase = await tx.purchase.update({
                where: { id: parseInt(id) },
                data: { status: 'received' },
                include: {
                    supplier: true,
                    items: {
                        include: { product: true }
                    }
                }
            });

            return updatedPurchase;
        });
    }

    async addPayment(id, paymentData, userId) {
        const purchase = await this.purchaseRepo.findById(id);
        
        if (!purchase) {
            throw new NotFoundError('Purchase');
        }

        const totalPaid = purchase.payments.reduce(
            (sum, p) => sum + parseFloat(p.amount), 
            0
        );
        const remaining = parseFloat(purchase.total) - totalPaid;

        if (remaining <= 0) {
            throw new BadRequestError('Pembelian sudah lunas');
        }

        if (parseFloat(paymentData.amount) > remaining) {
            throw new BadRequestError(
                `Jumlah pembayaran melebihi sisa tagihan (Rp ${remaining})`
            );
        }

        return await prisma.$transaction(async (tx) => {
            await tx.purchasePayment.create({
                data: {
                    purchaseId: parseInt(id),
                    amount: paymentData.amount,
                    paymentDate: paymentData.paymentDate || new Date(),
                    paymentMethod: paymentData.paymentMethod,
                    bankName: paymentData.bankName,
                    referenceCode: paymentData.referenceCode,
                    notes: paymentData.notes
                }
            });

            const newTotalPaid = totalPaid + parseFloat(paymentData.amount);
            const newRemaining = parseFloat(purchase.total) - newTotalPaid;

            let newStatus = purchase.status;
            if (newRemaining <= 0) {
                newStatus = 'paid';
            } else if (newTotalPaid > 0) {
                newStatus = 'debt';
            }

            const updatedPurchase = await tx.purchase.update({
                where: { id: parseInt(id) },
                data: { status: newStatus },
                include: {
                    supplier: true,
                    items: {
                        include: { product: true }
                    },
                    payments: true
                }
            });

            return updatedPurchase;
        });
    }

    async deletePurchase(id) {
        const purchase = await this.purchaseRepo.findById(id);
        
        if (!purchase) {
            throw new NotFoundError('Purchase');
        }

        if (purchase.status === 'received') {
            throw new BadRequestError(
                'Tidak dapat menghapus pembelian yang sudah diterima'
            );
        }

        return await this.purchaseRepo.delete(id);
    }

    async getSupplierRecap(supplierId, startDate, endDate) {
        const purchases = await this.purchaseRepo.getSupplierRecap(
            supplierId,
            startDate,
            endDate
        );

        const totalPurchases = purchases.length;
        const totalAmount = purchases.reduce(
            (sum, p) => sum + parseFloat(p.total), 
            0
        );
        const totalPaid = purchases.reduce((sum, p) => {
            const paid = p.payments.reduce((s, pay) => s + parseFloat(pay.amount), 0);
            return sum + paid;
        }, 0);
        const totalDebt = totalAmount - totalPaid;

        return {
            purchases,
            summary: {
                totalPurchases,
                totalAmount,
                totalPaid,
                totalDebt
            }
        };
    }

    async getDebtPurchases() {
        const purchases = await this.purchaseRepo.getDebtPurchases();

        return purchases.map(purchase => {
            const totalPaid = purchase.payments.reduce(
                (sum, p) => sum + parseFloat(p.amount), 
                0
            );
            const remaining = parseFloat(purchase.total) - totalPaid;
            
            const isOverdue = purchase.dueDate && new Date(purchase.dueDate) < new Date();

            return {
                ...purchase,
                totalPaid,
                remaining,
                isOverdue
            };
        });
    }
}