/**
 * Product Controller
 * Business Logic untuk Product Management
 */

import prisma from '../prisma.js';
import Pagination from '../utils/pagination.js';

class ProductController {
    /**
     * Get all products dengan pagination, search, filter
     */
    static async getAll(filters = {}) {
        const { page, limit, skip } = Pagination.getParams(filters);
        const { search, categoryId, brandId, lowStock } = filters;

        // Build where clause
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
        // Note: lowStock filter dipindah ke endpoint khusus reports/low-stock agar lebih optimal

        // Get products
        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                skip,
                take: limit,
                orderBy: Pagination.getSortParams(filters),
                include: {
                    category: { select: { id: true, name: true } },
                    brand: { select: { id: true, name: true } },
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
                stockMovements: {
                    take: 10,
                    // PERBAIKAN 1: createdAt -> date
                    orderBy: { date: 'desc' },
                    include: {
                        user: { select: { fullName: true } },
                    },
                },
            },
        });

        if (!product) {
            throw new Error('Product not found');
        }

        return product;
    }

    /**
     * Search products (untuk dropdown/autocomplete)
     */
    static async search(keyword) {
        const products = await prisma.product.findMany({
            where: {
                OR: [
                    { name: { contains: keyword, mode: 'insensitive' } },
                    { sku: { contains: keyword, mode: 'insensitive' } },
                    { barcode: { contains: keyword, mode: 'insensitive' } },
                ],
            },
            take: 10,
            select: {
                id: true,
                sku: true,
                barcode: true,
                name: true,
                price: true,
                stock: true,
                unit: true,
            },
        });

        return products;
    }

    /**
     * Create new product (Final Version)
     */
    static async create(data) {
        // 1. Validasi Duplikat SKU
        if (data.sku) {
            const existing = await prisma.product.findUnique({
                where: { sku: data.sku },
            });
            if (existing) throw new Error('SKU already exists');
        }

        // 2. Validasi Duplikat Barcode (Jika ada)
        if (data.barcode) {
            const existingBarcode = await prisma.product.findUnique({
                where: { barcode: data.barcode },
            });
            if (existingBarcode) throw new Error('Barcode already exists');
        }

        // 3. Gunakan Transaction agar data Produk & Stok masuk bersamaan
        const result = await prisma.$transaction(async (tx) => {
            // A. Buat Produk
            const product = await tx.product.create({
                data: {
                    sku: data.sku,
                    barcode: data.barcode || null,
                    name: data.name,
                    price: parseFloat(data.price),
                    buyPrice: parseFloat(data.buyPrice || 0),
                    stock: parseInt(data.stock || 0),
                    minStock: parseInt(data.minStock || 0),
                    unit: data.unit || null,
                    expiredDate: data.expiredDate ? new Date(data.expiredDate) : null,
                    categoryId: data.categoryId ? parseInt(data.categoryId) : null,
                    brandId: data.brandId ? parseInt(data.brandId) : null,
                },
                include: {
                    category: true,
                    brand: true,
                },
            });

            // B. Jika ada stok awal > 0, Catat ke History (StockMovement)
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
                        userId: 1, // Default ke admin
                    },
                });
            }

            return product;
        });

        return result;
    }

    /**
     * Update product
     */
    static async update(id, data) {
        const existing = await prisma.product.findUnique({
            where: { id: parseInt(id) },
        });

        if (!existing) {
            throw new Error('Product not found');
        }

        // Validasi SKU & Barcode duplikat
        if (data.sku && data.sku !== existing.sku) {
            const duplicate = await prisma.product.findUnique({ where: { sku: data.sku } });
            if (duplicate) throw new Error('SKU already exists');
        }
        if (data.barcode && data.barcode !== existing.barcode) {
            const duplicate = await prisma.product.findUnique({ where: { barcode: data.barcode } });
            if (duplicate) throw new Error('Barcode already exists');
        }

        const product = await prisma.product.update({
            where: { id: parseInt(id) },
            data: {
                sku: data.sku,
                barcode: data.barcode,
                name: data.name,
                price: data.price ? parseFloat(data.price) : undefined,
                buyPrice: data.buyPrice ? parseFloat(data.buyPrice) : undefined,
                minStock: data.minStock ? parseInt(data.minStock) : undefined,
                unit: data.unit,
                expiredDate: data.expiredDate ? new Date(data.expiredDate) : undefined,
                categoryId: data.categoryId ? parseInt(data.categoryId) : undefined,
                brandId: data.brandId ? parseInt(data.brandId) : undefined,
            },
            include: {
                category: true,
                brand: true,
            },
        });

        return product;
    }

    /**
     * Delete product
     */
    static async delete(id) {
        const existing = await prisma.product.findUnique({
            where: { id: parseInt(id) },
        });

        if (!existing) {
            throw new Error('Product not found');
        }

        // PERBAIKAN 4: Komentari validasi relasi tabel yg belum ada (PurchaseItem/SaleItem)
        /*
        const [purchaseItems, saleItems] = await Promise.all([
            prisma.purchaseItem.count({ where: { productId: parseInt(id) } }),
            prisma.saleItem.count({ where: { productId: parseInt(id) } }),
        ]);

        if (purchaseItems > 0 || saleItems > 0) {
            throw new Error('Cannot delete product that has been used in transactions');
        }
        */

        // Hapus stock movements dulu biar tidak error foreign key
        await prisma.stockMovement.deleteMany({
            where: { productId: parseInt(id) }
        });

        await prisma.product.delete({
            where: { id: parseInt(id) },
        });

        return { id: parseInt(id), message: 'Product deleted successfully' };
    }

    /**
     * Get products dengan stok dibawah minimal
     */
    static async getLowStock() {
        // PERBAIKAN 2: Tambahkan tanda kutip " pada nama kolom agar Postgres membacanya dengan benar
        const products = await prisma.$queryRaw`
        SELECT p.*, c.name as category_name, b.name as brand_name
        FROM products p
        LEFT JOIN categories c ON p."categoryId" = c.id
        LEFT JOIN brands b ON p."brandId" = b.id
        WHERE p.stock <= p."minStock"
        ORDER BY p.stock ASC
        `;

        return products;
    }

    /**
     * Get products yang expired atau mendekati expired
     */
    static async getExpired(daysBeforeExpired = 30) {
        const dateLimit = new Date();
        dateLimit.setDate(dateLimit.getDate() + parseInt(daysBeforeExpired));

        const products = await prisma.product.findMany({
            where: {
                expiredDate: {
                    lte: dateLimit,
                },
            },
            include: {
                category: { select: { name: true } },
                brand: { select: { name: true } },
            },
            orderBy: { expiredDate: 'asc' },
        });

        return products;
    }

    /**
     * Get stock movements untuk produk tertentu
     */
    static async getStockMovements(productId, filters = {}) {
        const { page, limit, skip } = Pagination.getParams(filters);

        const where = { productId: parseInt(productId) };

        if (filters.startDate && filters.endDate) {
            where.date = { // PERBAIKAN 3: movementDate -> date
                gte: new Date(filters.startDate),
                lte: new Date(filters.endDate),
            };
        }

        const [movements, total] = await Promise.all([
            prisma.stockMovement.findMany({
                where,
                skip,
                take: limit,
                orderBy: { date: 'desc' }, // PERBAIKAN 3: movementDate -> date
                include: {
                    // User sementara dikomentari jika tabel/relasinya belum siap, tapi harusnya aman krn userId ada
                    // user: { select: { fullName: true } }, 
                },
            }),
            prisma.stockMovement.count({ where }),
        ]);

        const pagination = Pagination.getMetadata(total, page, limit);

        return { movements, pagination };
    }

    /**
     * Import products dari CSV (Restore)
     * Fitur ini otomatis memanggil method create() yang sudah kita perbaiki,
     * jadi stok awal dari CSV juga akan tercatat di history!
     */
    static async importFromCSV(products) {
        const results = {
            success: [],
            failed: [],
        };

        for (const item of products) {
            try {
                // 1. Validasi Field Wajib
                if (!item.name || !item.price) {
                    results.failed.push({
                        row: item,
                        error: 'Name and price are required',
                    });
                    continue;
                }

                // 2. Validasi Duplikat SKU (Manual check agar tidak throw error)
                if (item.sku) {
                    const existing = await prisma.product.findUnique({
                        where: { sku: item.sku },
                    });
                    if (existing) {
                        results.failed.push({
                            row: item,
                            error: 'SKU already exists',
                        });
                        continue;
                    }
                }

                // 3. Panggil method create yang sudah "sakti" (ada transaction-nya)
                // Pastikan format data CSV disesuaikan dengan field database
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
                    // expiredDate perlu handling khusus jika format string
                };

                const product = await this.create(productData);
                results.success.push(product);

            } catch (error) {
                results.failed.push({
                    row: item,
                    error: error.message,
                });
            }
        }

        return results;
    }

    /**
     * Generate barcode untuk product
     */
    static generateBarcode(productId) {
        const timestamp = Date.now().toString().slice(-6);
        const id = productId.toString().padStart(2, '0');
        return `${id}${timestamp}`;
    }
}

export default ProductController;