class ResponseFormatter {
  /**
   * Success response
   */
  static success(res, message = 'Success', data = null, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Success response with pagination
   */
  static successWithPagination(res, message = 'Success', data = [], pagination = {}, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      pagination: {
        page: pagination.page || 1,
        limit: pagination.limit || 10,
        total: pagination.total || 0,
        totalPages: pagination.totalPages || 0,
      },
    });
  }

  /**
   * Error response
   */
  static error(res, message = 'Error', error = null, statusCode = 500) {
    const response = {
      success: false,
      message,
    };

    // Hanya tampilkan error detail di development
    if (process.env.NODE_ENV === 'development' && error) {
      response.error = error.message || error;
      response.stack = error.stack;
    }

    return res.status(statusCode).json(response);
  }

  /**
   * Validation error response
   */
  static validationError(res, errors = []) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors,
    });
  }

  /**
   * Not found response
   */
  static notFound(res, message = 'Data not found') {
    return res.status(404).json({
      success: false,
      message,
    });
  }

  /**
   * Unauthorized response
   */
  static unauthorized(res, message = 'Unauthorized') {
    return res.status(401).json({
      success: false,
      message,
    });
  }

  /**
   * Forbidden response
   */
  static forbidden(res, message = 'Forbidden - Insufficient permissions') {
    return res.status(403).json({
      success: false,
      message,
    });
  }

  /**
   * Conflict response (data sudah ada)
   */
  static conflict(res, message = 'Data already exists') {
    return res.status(409).json({
      success: false,
      message,
    });
  }
}

export default ResponseFormatter;