import { helpers } from '../utils/helpers.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';
import prisma from '../config/database.js';

export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError('Token not provided');
        }

        const token = authHeader.substring(7);
        const decoded = helpers.verifyToken(token);

        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            include: { role: true }
        });

        if (!user || !user.isActive) {
            throw new UnauthorizedError('User not found or inactive');
        }

        req.user = {
            id: user.id,
            username: user.username,
            fullName: user.fullName,
            roleId: user.roleId,
            roleName: user.role?.name
        };

        next();
    } catch (error) {
        next(error);
    }
};

export const authorize = (allowedRoles = []) => {
    return (req, res, next) => {
        try {
            if (!req.user) {
                throw new UnauthorizedError('User not authenticated');
            }

            const userRole = req.user.roleName?.toLowerCase();

            if (!allowedRoles.includes(userRole)) {
                throw new ForbiddenError(
                    'You do not have permission to access this resource'
                );
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};