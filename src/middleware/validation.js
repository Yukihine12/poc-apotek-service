// src/middleware/validation.js
import { validationResult } from 'express-validator';
import ResponseFormatter from '../utils/ResponseFormatter.js';

/**
 * Validate request menggunakan express-validator
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return ResponseFormatter.validationError(
      res,
      errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      }))
    );
  }

  next();
};