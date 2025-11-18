import prisma from '../prisma.js';

class CodeGenerator {
  /**
   * Generate unique code untuk berbagai entity
   */
  static async generate(type, prefix) {
    let count;

    switch (type) {
      case 'product':
        count = await prisma.product.count();
        return `${prefix || 'PRD'}${String(count + 1).padStart(6, '0')}`;

      case 'customer':
        count = await prisma.customer.count();
        return `${prefix || 'CUST'}${String(count + 1).padStart(4, '0')}`;

      case 'supplier':
        count = await prisma.supplier.count();
        return `${prefix || 'SUP'}${String(count + 1).padStart(4, '0')}`;

      case 'category':
        count = await prisma.category.count();
        return `${prefix || 'CAT'}${String(count + 1).padStart(3, '0')}`;

      case 'brand':
        count = await prisma.brand.count();
        return `${prefix || 'BRD'}${String(count + 1).padStart(3, '0')}`;

      case 'role':
        count = await prisma.role.count();
        return `${prefix || ''}${String(count + 1).padStart(4, '0')}`;

      default:
        const timestamp = Date.now().toString().slice(-8);
        return `${prefix || 'GEN'}${timestamp}`;
    }
  }

  /**
   * Generate invoice number dengan format tanggal
   */
  static generateInvoiceNumber(prefix, additionalSeq = 0) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const seq = String(additionalSeq).padStart(4, '0');

    return `${prefix}${year}${month}${day}${seq}`;
  }
}

export default CodeGenerator;