// src/middleware/permission.js
import prisma from '../prisma.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

/**
 * Check User Permission
 * @param {string} module - Module name (barang, penjualan, pembelian, etc)
 * @param {number} requiredLevel - Required access level (0-5)
 */
export const checkPermission = (module, requiredLevel = 1) => {
    return async (req, res, next) => {
        try {
        const userId = req.user.id; // Diambil dari middleware authenticate

        // Get user with role and permissions
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
            role: {
                include: {
                permissions: true,
                },
            },
            },
        });

        if (!user || !user.role) {
            return ResponseFormatter.forbidden(res, 'No role assigned');
        }

        // Admin bypass (role name = 'admin')
        if (user.role.name.toLowerCase() === 'admin') {
            return next();
        }

        // Find permission for module
        const permission = user.role.permissions.find(
            (p) => p.module.toLowerCase() === module.toLowerCase()
        );

        if (!permission || permission.accessLevel < requiredLevel) {
            return ResponseFormatter.forbidden(
            res,
            `Insufficient permission for ${module} module`
            );
        }

        next();
        } catch (error) {
        console.error('Permission check error:', error);
        return ResponseFormatter.error(res, 'Permission check failed', error);
        }
    };
};

/**
 * Check if user is admin
 */
export const isAdmin = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { role: true },
        });

        if (!user || !user.role || user.role.name.toLowerCase() !== 'admin') {
        return ResponseFormatter.forbidden(res, 'Admin access required');
        }

        next();
    } catch (error) {
        return ResponseFormatter.error(res, 'Permission check failed', error);
    }
};