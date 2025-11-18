/**
 * Purchase Controller
 * Business Logic untuk Purchase Management (Source: PDF hal 18-23)
 */

import prisma from '../prisma.js';
import Pagination from '../utils/pagination.js';

class PurchaseController {
  /**
   * Get all purchases
   */
  static async getAll(filters = {}) {
    const { page, limit, skip } = Pagination.getParams(filters);
    const { status, supplierId, startDate, endDate } = filters;

    const where = {};

    if (status) where.status = status;
    if (supplierId) where.supplierId = parseInt(supplierId);
    if (startDate && endDate) {
      where.purchaseDate = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    const [purchases, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        skip,
        take: limit,
        orderBy: { purchaseDate: 'desc' },
        include: {
          supplier: { select: { id: true, name: true } },
          user: { select: { id: true, fullName: true } },
          items: {
            include: {
              product: { select: { id: true, name: true, sku: true } },
            },
          },
        },
      }),
      prisma.purchase.count({ where }),
    ]);

    const pagination = Pagination.getMetadata(total, page, limit);

    return { purchases, pagination };
  }

  /**
   * Get purchase by ID
   */
  static async getById(id) {
    const purchase = await prisma.purchase.findUnique({
      where: { id: parseInt(id) },
      include: {
        supplier: true,
        user: { select: { fullName: true } },
        paymentMethod: true,
        items: {
          include: {
            product: true,
          },
        },
        payments: {
          include: {
            paymentMethod: true,
          },
        },
      },
    });

    if (!purchase) {
      throw new Error('Purchase not found');
    }

    return purchase;
  }

  /**
   * Create new purchase (Draft)
   */
  static async create(data, userId) {
    const { supplierId, items, notes, poNumber, dueDate } = data;

    // Generate invoice number
    const invoiceNo = await this.generateInvoiceNumber();

    // Calculate totals
    let subtotal = 0;
    for (const item of items) {
      item.subtotal = parseFloat(item.quantity) * parseFloat(item.price);
      subtotal += item.subtotal;
    }

    const discount = parseFloat(data.discount || 0);
    const tax = parseFloat(data.tax || 0);
    const total = subtotal - discount + tax;

    const purchase = await prisma.purchase.create({
      data: {
        invoiceNo,
        poNumber,
        purchaseDate: new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        status: 'draft',
        supplierId: supplierId ? parseInt(supplierId) : null,
        userId: userId,
        subtotal,
        discount,
        tax,
        total,
        notes,
        items: {
          create: items.map((item) => ({
            productId: parseInt(item.productId),
            quantity: parseInt(item.quantity),
            price: parseFloat(item.price),
            subtotal: item.subtotal,
          })),
        },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    return purchase;
  }

  /**
   * Update purchase (only draft)
   */
  static async update(id, data) {
    const existing = await prisma.purchase.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existing) {
      throw new Error('Purchase not found');
    }

    if (existing.status !== 'draft') {
      throw new Error('Only draft purchases can be updated');
    }

    // Recalculate if items changed
    let subtotal = existing.subtotal;
    if (data.items) {
      subtotal = 0;
      for (const item of data.items) {
        item.subtotal = parseFloat(item.quantity) * parseFloat(item.price);
        subtotal += item.subtotal;
      }

      // Delete existing items
      await prisma.purchaseItem.deleteMany({
        where: { purchaseId: parseInt(id) },
      });
    }

    const discount = data.discount !== undefined ? parseFloat(data.discount) : existing.discount;
    const tax = data.tax !== undefined ? parseFloat(data.tax) : existing.tax;
    const total = subtotal - discount + tax;

    const purchase = await prisma.purchase.update({
      where: { id: parseInt(id) },
      data: {
        supplierId: data.supplierId ? parseInt(data.supplierId) : undefined,
        poNumber: data.poNumber,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        notes: data.notes,
        subtotal,
        discount,
        tax,
        total,
        items: data.items
          ? {
              create: data.items.map((item) => ({
                productId: parseInt(item.productId),
                quantity: parseInt(item.quantity),
                price: parseFloat(item.price),
                subtotal: item.subtotal,
              })),
            }
          : undefined,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    return purchase;
  }

  /**
   * Process purchase (change status to processed)
   */
  static async process(id) {
    const purchase = await this.getById(id);

    if (purchase.status !== 'draft') {
      throw new Error('Only draft purchases can be processed');
    }

    const updated = await prisma.purchase.update({
      where: { id: parseInt(id) },
      data: { status: 'processed' },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Pay purchase (lunas)
   */
  static async pay(id, paymentData, userId) {
    const purchase = await this.getById(id);

    if (purchase.status !== 'processed') {
      throw new Error('Purchase must be processed first');
    }

    // Create payment record
    await prisma.payment.create({
      data: {
        paymentFor: 'purchase',
        purchaseId: parseInt(id),
        amount: purchase.total,
        paymentDate: new Date(),
        paymentMethodId: parseInt(paymentData.paymentMethodId),
        referenceNo: paymentData.referenceNo,
        notes: paymentData.notes,
      },
    });

    // Update purchase status
    const updated = await prisma.purchase.update({
      where: { id: parseInt(id) },
      data: {
        status: 'paid',
        paymentMethodId: parseInt(paymentData.paymentMethodId),
      },
    });

    return updated;
  }

  /**
   * Mark purchase as debt (hutang)
   */
  static async markAsDebt(id, dueDate) {
    const purchase = await this.getById(id);

    if (purchase.status !== 'processed') {
      throw new Error('Purchase must be processed first');
    }

    const updated = await prisma.purchase.update({
      where: { id: parseInt(id) },
      data: {
        status: 'paid', // Status tetap paid, tapi belum ada payment
        dueDate: dueDate ? new Date(dueDate) : undefined,
      },
    });

    return updated;
  }

  /**
   * Receive goods (terima barang)
   */
  static async receiveGoods(id, receivedItems, userId) {
    const purchase = await this.getById(id);

    if (purchase.status !== 'paid') {
      throw new Error('Purchase must be paid first');
    }

    // Update received quantity untuk setiap item
    for (const item of receivedItems) {
      await prisma.purchaseItem.update({
        where: { id: parseInt(item.itemId) },
        data: {
          receivedQty: parseInt(item.receivedQty),
        },
      });

      // Create stock movement
      const product = await prisma.product.findUnique({
        where: { id: parseInt(item.productId) },
      });

      await prisma.stockMovement.create({
        data: {
          referenceNo: purchase.invoiceNo,
          movementType: 'in',
          productId: parseInt(item.productId),
          quantity: parseInt(item.receivedQty),
          stockBefore: product.stock,
          stockAfter: product.stock + parseInt(item.receivedQty),
          supplierId: purchase.supplierId,
          userId: userId,
          notes: `Purchase ${purchase.invoiceNo}`,
        },
      });

      // Update product stock
      await prisma.product.update({
        where: { id: parseInt(item.productId) },
        data: {
          stock: {
            increment: parseInt(item.receivedQty),
          },
        },
      });
    }

    // Check if all items received
    const items = await prisma.purchaseItem.findMany({
      where: { purchaseId: parseInt(id) },
    });

    const allReceived = items.every((item) => item.receivedQty >= item.quantity);

    // Update purchase status
    const updated = await prisma.purchase.update({
      where: { id: parseInt(id) },
      data: {
        status: allReceived ? 'completed' : 'received',
      },
    });

    return updated;
  }

  /**
   * Pay purchase debt
   */
  static async payDebt(id, paymentData, userId) {
    const purchase = await this.getById(id);

    // Check if there's remaining debt
    const totalPaid = purchase.payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    const remaining = parseFloat(purchase.total) - totalPaid;

    if (remaining <= 0) {
      throw new Error('This purchase has been fully paid');
    }

    const paymentAmount = parseFloat(paymentData.amount);

    if (paymentAmount > remaining) {
      throw new Error('Payment amount exceeds remaining debt');
    }

    // Create payment record
    await prisma.payment.create({
      data: {
        paymentFor: 'purchase',
        purchaseId: parseInt(id),
        amount: paymentAmount,
        paymentDate: new Date(),
        paymentMethodId: parseInt(paymentData.paymentMethodId),
        referenceNo: paymentData.referenceNo,
        notes: paymentData.notes,
      },
    });

    return { message: 'Payment recorded successfully', remaining: remaining - paymentAmount };
  }

  /**
   * Cancel purchase
   */
  static async cancel(id) {
    const purchase = await this.getById(id);

    if (['received', 'completed'].includes(purchase.status)) {
      throw new Error('Cannot cancel purchase that has received goods');
    }

    const updated = await prisma.purchase.update({
      where: { id: parseInt(id) },
      data: { status: 'cancelled' },
    });

    return updated;
  }

  /**
   * Delete purchase (only draft)
   */
  static async delete(id) {
    const purchase = await this.getById(id);

    if (purchase.status !== 'draft') {
      throw new Error('Only draft purchases can be deleted');
    }

    await prisma.purchase.delete({
      where: { id: parseInt(id) },
    });

    return { message: 'Purchase deleted successfully' };
  }

  /**
   * Get purchase recap by supplier and date range
   */
  static async getRecap(supplierId, startDate, endDate) {
    const where = {
      supplierId: parseInt(supplierId),
      purchaseDate: {
        gte: new Date(startDate),
        lte: new Date(endDate),
      },
    };

    const purchases = await prisma.purchase.findMany({
      where,
      include: {
        supplier: true,
        items: {
          include: {
            product: true,
          },
        },
        payments: true,
      },
      orderBy: { purchaseDate: 'desc' },
    });

    // Calculate summary
    let totalPurchase = 0;
    let totalPaid = 0;
    let totalDebt = 0;

    for (const purchase of purchases) {
      totalPurchase += parseFloat(purchase.total);
      const paid = purchase.payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      totalPaid += paid;
      totalDebt += parseFloat(purchase.total) - paid;
    }

    return {
      summary: {
        totalPurchase,
        totalPaid,
        totalDebt,
        totalTransactions: purchases.length,
      },
      purchases,
    };
  }

  /**
   * Get all purchases with debt
   */
  static async getWithDebt() {
    const purchases = await prisma.purchase.findMany({
      where: {
        status: {
          in: ['paid', 'received', 'completed'],
        },
      },
      include: {
        supplier: true,
        payments: true,
      },
    });

    // Filter yang masih punya hutang
    const withDebt = purchases.filter((purchase) => {
      const totalPaid = purchase.payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      const remaining = parseFloat(purchase.total) - totalPaid;
      return remaining > 0;
    });

    return withDebt.map((purchase) => {
      const totalPaid = purchase.payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      return {
        ...purchase,
        totalPaid,
        remaining: parseFloat(purchase.total) - totalPaid,
      };
    });
  }

  /**
   * Generate invoice number
   */
  static async generateInvoiceNumber() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    // Count purchases today
    const count = await prisma.purchase.count({
      where: {
        createdAt: {
          gte: new Date(today.setHours(0, 0, 0, 0)),
          lt: new Date(today.setHours(23, 59, 59, 999)),
        },
      },
    });

    const sequence = String(count + 1).padStart(4, '0');

    return `PO${year}${month}${day}${sequence}`;
  }
}

export default PurchaseController;