/**
 * Auth Controller
 * Business Logic untuk Authentication
 */

import prisma from '../prisma.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

class AuthController {
  /**
   * Login user
   */
  static async login(username, password) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        role: true, // <--- PERBAIKAN: Cukup ambil role saja, hapus permissions
      },
    });

    if (!user) {
      throw new Error('Invalid username or password');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      throw new Error('Invalid username or password');
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        roleId: user.roleId,
        role: user.role?.name // Tambahan info role di token
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Generate refresh token
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
      { expiresIn: '7d' }
    );

    // Remove password from response
    delete user.password;

    return {
      user,
      token,
      refreshToken,
    };
  }

  /**
   * Refresh token
   */
  static async refreshToken(refreshToken) {
    try {
      const decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret'
      );

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: {
          role: true, // <--- PERBAIKAN: Hapus include permissions
        },
      });

      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      // Generate new access token
      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          roleId: user.roleId,
          role: user.role?.name
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      delete user.password;

      return { user, token };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Get current user info
   */
  static async getCurrentUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true, // <--- PERBAIKAN: Hapus include permissions
      },
      // Hapus select spesifik agar include role bekerja, atau tambahkan role di select
    });

    if (!user) {
      throw new Error('User not found');
    }
    
    delete user.password; // Pastikan password tidak dikirim
    return user;
  }

  /**
   * Change password
   */
  static async changePassword(userId, oldPassword, newPassword) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify old password
    const isValidPassword = await bcrypt.compare(oldPassword, user.password);

    if (!isValidPassword) {
      throw new Error('Invalid old password');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Password changed successfully' };
  }

  /**
   * Reset password dengan PIN
   */
  static async resetPassword(pin) {
    // Get PIN dari settings (asumsi tabel setting ada, jika tidak hapus logika ini)
    // const pinSetting = await prisma.setting.findUnique({ where: { key: 'pin_reset' } });
    // const correctPin = pinSetting?.value || '123456';
    
    // Sederhanakan dulu untuk sementara:
    const correctPin = '123456';

    if (pin !== correctPin) {
      throw new Error('Invalid PIN');
    }

    // Reset admin password ke default
    const defaultPassword = await bcrypt.hash('admin', 10);

    await prisma.user.updateMany({
      where: {
        role: {
          name: 'admin', // Pastikan role name di DB huruf kecil 'admin' atau sesuaikan
        },
      },
      data: {
        username: 'admin',
        password: defaultPassword,
      },
    });

    return { message: 'Admin account has been reset to default credentials' };
  }

  /**
   * Validate token
   */
  static validateToken(token) {
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'your-secret-key'
      );
      return decoded;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

export default AuthController;