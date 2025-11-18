// src/middleware/auth.js
import jwt from 'jsonwebtoken';
import ResponseFormatter from '../utils/ResponseFormatter.js';

/**
 * Authentication Middleware
 * Verify JWT token
 */
export const authenticate = (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return ResponseFormatter.unauthorized(res, 'No token provided');
        }

        const token = authHeader.substring(7); // Remove 'Bearer '

        // Verify token
        const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'your-secret-key'
        );

        // Attach user info to request
        req.user = decoded;

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
        return ResponseFormatter.unauthorized(res, 'Invalid token');
        }
        if (error.name === 'TokenExpiredError') {
        return ResponseFormatter.unauthorized(res, 'Token expired');
        }
        return ResponseFormatter.error(res, 'Authentication failed', error);
    }
};

/**
 * Optional Authentication
 * Token tidak wajib, tapi kalau ada harus valid
 */
export const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || 'your-secret-key'
        );
        req.user = decoded;
        }

        next();
    } catch (error) {
        // Ignore token errors for optional auth
        next();
    }
};