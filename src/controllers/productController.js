import prisma from '../prisma.js';
import Pagination from '../utils/pagination.js';

class ProductController {
    /**
     * Get all products dengan pagination, search, filter
     */
    static async getAll(filters = {}) {
        const { page, limit, skip } = Pagination.getParams(filters);
        const { search, categoryId, brandId } = filters;

        const where = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } },
                { barcode: { contains: search, mode: 'insensitive' } },
            ];
        }
        if (categoryId) where.categoryId = parseInt(categoryId);
        if (brandId) where.brandId = parseInt(brandId);

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                skip,
                take: limit,
                orderBy: Pagination.getSortParams(filters),
                include: {
                    category: { select: { id: true, name: true } },
                    brand: { select: { id: true, name: true } },
                    supplier: { select: { id: true, name: true } },
                },
            }),
            prisma.product.count({ where }),
        ]);

        const pagination = Pagination.getMetadata(total, page, limit);
        return { products, pagination };
    }

    /**
     * Get product by ID dengan detail lengkap
     */
    static async getById(id) {
        const product = await prisma.product.findUnique({
            where: { id: parseInt(id) },
            include: {
                category: true,
                brand: true,
                supplier: true,
                stockMovements: {
                    take: 10,
                    orderBy: { date: 'desc' },
                    include: {
                        user: { select: { fullName: true } },
                        supplier: { select: { name: true } },
                    },
                },
            },
        });

        if (!product) throw new Error('Product not found');
        return product;
    }

    /**
     * Create new product (Full Version - Standard & Advanced Tabs)
     */
    static async create(data) {
        // 1. Validasi Unik
        if (data.sku) {
            const existing = await prisma.product.findUnique({ where: { sku: data.sku } });
            if (existing) throw new Error('SKU already exists');
        }
        if (data.barcode) {
            const existingBarcode = await prisma.product.findUnique({ where: { barcode: data.barcode } });
            if (existingBarcode) throw new Error('Barcode already exists');
        }

        // 2. Transaction (Simpan Produk + Catat Stok Awal)
        return await prisma.$transaction(async (tx) => {
            const product = await tx.product.create({
                data: {
                    // Standard
                    sku: data.sku,
                    barcode: data.barcode || null,
                    name: data.name,
                    price: parseFloat(data.price || 0),
                    buyPrice: parseFloat(data.buyPrice || 0),
                    stock: parseInt(data.stock || 0),
                    minStock: parseInt(data.minStock || 0),
                    unit: data.unit || null,
                    categoryId: data.categoryId ? parseInt(data.categoryId) : null,
                    brandId: data.brandId ? parseInt(data.brandId) : null,
                    
                    // Advanced
                    supplierId: data.supplierId ? parseInt(data.supplierId) : null,
                    location: data.location || null,
                    size: data.size || null,
                    color: data.color || null,
                    description: data.description || null,
                    image: data.image || null,
                    expiredDate: data.expiredDate ? new Date(data.expiredDate) : null,
                },
                include: {
                    category: true,
                    brand: true,
                },
            });

            // Jika ada stok awal, catat history
            if (product.stock > 0) {
                await tx.stockMovement.create({
                    data: {
                        referenceNo: `INIT-${product.sku}`,
                        movementType: 'in',
                        productId: product.id,
                        quantity: product.stock,
                        stockBefore: 0,
                        stockAfter: product.stock,
                        notes: 'Stok Awal (Initial Stock)',
                        userId: 1, // Default Admin 
                        supplierId: product.supplierId,
                    },
                });
            }

            return product;
        });
    }

    /**
     * Update product (Full Version)
     */
    static async update(id, data) {
        const existing = await prisma.product.findUnique({ where: { id: parseInt(id) } });
        if (!existing) throw new Error('Product not found');

        // Validasi Duplikat
        if (data.sku && data.sku !== existing.sku) {
            const duplicate = await prisma.product.findUnique({ where: { sku: data.sku } });
            if (duplicate) throw new Error('SKU already exists');
        }
        if (data.barcode && data.barcode !== existing.barcode) {
            const duplicate = await prisma.product.findUnique({ where: { barcode: data.barcode } });
            if (duplicate) throw new Error('Barcode already exists');
        }

        // Update data (Stok tidak diupdate dari sini)
        return await prisma.product.update({
            where: { id: parseInt(id) },
            data: {
                sku: data.sku,
                barcode: data.barcode,
                name: data.name,
                price: data.price ? parseFloat(data.price) : undefined,
                buyPrice: data.buyPrice ? parseFloat(data.buyPrice) : undefined,
                unit: data.unit,
                minStock: data.minStock ? parseInt(data.minStock) : undefined,
                categoryId: data.categoryId ? parseInt(data.categoryId) : undefined,
                brandId: data.brandId ? parseInt(data.brandId) : undefined,
                
                // Advanced
                supplierId: data.supplierId ? parseInt(data.supplierId) : undefined,
                location: data.location,
                size: data.size,
                color: data.color,
                description: data.description,
                image: data.image,
                expiredDate: data.expiredDate ? new Date(data.expiredDate) : undefined,
            },
        });
    }

    /**
     * Delete product
     */
    static async delete(id) {
        const existing = await prisma.product.findUnique({ where: { id: parseInt(id) } });
        if (!existing) throw new Error('Product not found');

        // Hapus history stok dulu (Cascade manual)
        await prisma.stockMovement.deleteMany({ where: { productId: parseInt(id) } });

        await prisma.product.delete({ where: { id: parseInt(id) } });

        return { id: parseInt(id), message: 'Product deleted successfully' };
    }

    /**
     * Get Low Stock Products
     */
    static async getLowStock() {
        return await prisma.$queryRaw`
            SELECT p.*, c.name as category_name, b.name as brand_name
            FROM products p
            LEFT JOIN categories c ON p."categoryId" = c.id
            LEFT JOIN brands b ON p."brandId" = b.id
            WHERE p.stock <= p."minStock"
            ORDER BY p.stock ASC
        `;
    }

    /**
     * Get Expired Products
     */
    static async getExpired(daysBeforeExpired = 30) {
        const dateLimit = new Date();
        dateLimit.setDate(dateLimit.getDate() + parseInt(daysBeforeExpired));

        return await prisma.product.findMany({
            where: { expiredDate: { lte: dateLimit } },
            include: {
                category: { select: { name: true } },
                brand: { select: { name: true } },
            },
            orderBy: { expiredDate: 'asc' },
        });
    }

    /**
     * Get Stock Movements
     */
    static async getStockMovements(productId, filters = {}) {
        const { page, limit, skip } = Pagination.getParams(filters);
        const where = { productId: parseInt(productId) };

        if (filters.startDate && filters.endDate) {
            where.date = {
                gte: new Date(filters.startDate),
                lte: new Date(filters.endDate),
            };
        }

        const [movements, total] = await Promise.all([
            prisma.stockMovement.findMany({
                where,
                skip,
                take: limit,
                orderBy: { date: 'desc' },
                include: {
                    user: { select: { fullName: true } },
                    supplier: { select: { name: true } },
                },
            }),
            prisma.stockMovement.count({ where }),
        ]);

        const pagination = Pagination.getMetadata(total, page, limit);
        return { movements, pagination };
    }

    /**
     * Search Products
     */
    static async search(keyword) {
        return await prisma.product.findMany({
            where: {
                OR: [
                    { name: { contains: keyword, mode: 'insensitive' } },
                    { sku: { contains: keyword, mode: 'insensitive' } },
                    { barcode: { contains: keyword, mode: 'insensitive' } },
                ],
            },
            take: 10,
        });
    }

    /**
     * Import from CSV
     */
    static async importFromCSV(products) {
        const results = { success: [], failed: [] };
        for (const item of products) {
            try {
                if (!item.name || !item.price) throw new Error('Name and price required');
                
                const productData = {
                    sku: item.sku,
                    barcode: item.barcode,
                    name: item.name,
                    price: item.price,
                    buyPrice: item.buyPrice,
                    stock: item.stock,
                    minStock: item.minStock,
                    unit: item.unit,
                    categoryId: item.categoryId,
                    brandId: item.brandId,
                    supplierId: item.supplierId,
                };
                
                const product = await this.create(productData);
                results.success.push(product);
            } catch (error) {
                results.failed.push({ row: item, error: error.message });
            }
        }
        return results;
    }
}

export default ProductController;