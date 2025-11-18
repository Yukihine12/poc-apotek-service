// src/middleware/errorHandler.js
import ResponseFormatter from '../utils/ResponseFormatter.js';

/**
 * Global Error Handler
 * Catch all errors yang tidak di-handle
 */
export const errorHandler = (err, req, res, next) => {
    console.error('Global Error Handler:', err);

    // Prisma errors
    if (err.code) {
        if (err.code === 'P2002') {
        return ResponseFormatter.conflict(
            res,
            `Duplicate value for field: ${err.meta?.target?.join(', ')}`
        );
        }
        if (err.code === 'P2025') {
        return ResponseFormatter.notFound(res, 'Record not found');
        }
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return ResponseFormatter.unauthorized(res, 'Invalid token');
    }
    if (err.name === 'TokenExpiredError') {
        return ResponseFormatter.unauthorized(res, 'Token expired');
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        return ResponseFormatter.validationError(res, err.errors);
    }

    // Default error
    return ResponseFormatter.error(
        res,
        err.message || 'Internal server error',
        err,
        err.statusCode || 500
    );
    };

    /**
     * 404 Not Found Handler
     */
    export const notFoundHandler = (req, res) => {
    return ResponseFormatter.notFound(
        res,
        `Route ${req.method} ${req.path} not found`
    );
};