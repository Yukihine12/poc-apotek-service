import { AppError } from '../utils/errors.js';
import { ApiResponse } from '../utils/response.js';

export const errorMiddleware = (err, req, res, next) => {
    console.error('Error:', err);

    // Prisma errors
    if (err.code === 'P2002') {
        return ApiResponse.error(
            res,
            `${err.meta?.target?.[0] || 'Field'} already exists`,
            409
        );
    }

    if (err.code === 'P2025') {
        return ApiResponse.error(res, 'Record not found', 404);
    }

    if (err.code === 'P2003') {
        return ApiResponse.error(res, 'Foreign key constraint failed', 400);
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return ApiResponse.error(res, 'Invalid token', 401);
    }

    if (err.name === 'TokenExpiredError') {
        return ApiResponse.error(res, 'Token expired', 401);
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        return ApiResponse.error(res, err.message, 400, err.errors);
    }

    // Custom app errors
    if (err instanceof AppError) {
        return ApiResponse.error(
            res, 
            err.message, 
            err.statusCode, 
            err.errors || null
        );
    }

    // Default error
    return ApiResponse.error(
        res,
        process.env.NODE_ENV === 'development' 
            ? err.message 
            : 'Internal server error',
        err.statusCode || 500
    );
};