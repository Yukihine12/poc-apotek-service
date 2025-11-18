import AuthController from '../controllers/authController.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

class AuthHandler {
  static async login(req, res) {
    try {
      const { username, password } = req.body;
      const result = await AuthController.login(username, password);
      return ResponseFormatter.success(res, 'Login successful', result);
    } catch (error) {
      console.error('Login error:', error);
      return ResponseFormatter.unauthorized(res, error.message);
    }
  }

  static async refresh(req, res) {
    try {
      const { refreshToken } = req.body;
      const result = await AuthController.refreshToken(refreshToken);
      return ResponseFormatter.success(res, 'Token refreshed', result);
    } catch (error) {
      console.error('Refresh token error:', error);
      return ResponseFormatter.unauthorized(res, error.message);
    }
  }

  static async getCurrentUser(req, res) {
    try {
      const user = await AuthController.getCurrentUser(req.user.id);
      return ResponseFormatter.success(res, 'User retrieved', user);
    } catch (error) {
      console.error('Get current user error:', error);
      return ResponseFormatter.error(res, error.message, error);
    }
  }

  static async changePassword(req, res) {
    try {
      const { oldPassword, newPassword } = req.body;
      const result = await AuthController.changePassword(req.user.id, oldPassword, newPassword);
      return ResponseFormatter.success(res, result.message);
    } catch (error) {
      console.error('Change password error:', error);
      return ResponseFormatter.error(res, error.message, error, 400);
    }
  }

  static async resetPassword(req, res) {
    try {
      const { pin } = req.body;
      const result = await AuthController.resetPassword(pin);
      return ResponseFormatter.success(res, result.message);
    } catch (error) {
      console.error('Reset password error:', error);
      return ResponseFormatter.error(res, error.message, error, 400);
    }
  }

  static async logout(req, res) {
    try {
      return ResponseFormatter.success(res, 'Logout successful');
    } catch (error) {
      console.error('Logout error:', error);
      return ResponseFormatter.error(res, error.message, error);
    }
  }
}

export default AuthHandler;