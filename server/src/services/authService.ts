import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pgPool, redisClient } from '../config/database';

// ===== INTERFACES & TYPES =====
export interface User {
  id: string;
  username: string;
  email: string;
  avatar_url?: string;
  status: string;
  last_activity: Date;
  productivity_score: number;
  preferences: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  avatar_url?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

// ✅ FIXED: Payload for JWT signing (without iat/exp)
export interface TokenPayload {
  userId: string;
  username: string;
  email: string;
}

// ✅ FIXED: Decoded JWT payload (with iat/exp)
export interface DecodedJWTPayload extends TokenPayload {
  iat: number;
  exp: number;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

// ===== AUTH SERVICE CLASS =====
class AuthService {
  private readonly SALT_ROUNDS = 12;

  // ✅ KEPT: Your original approach - it works!
  private readonly JWT_SECRET: string;
  private readonly JWT_REFRESH_SECRET: string;
  private readonly JWT_EXPIRES_IN: string;
  private readonly JWT_REFRESH_EXPIRES_IN: string;

  constructor() {
    // ✅ SECURE: Direct environment variables with fallbacks
    this.JWT_SECRET = process.env.JWT_SECRET!;
    this.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;
    this.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
    this.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

    // Validate secrets on initialization
    this.validateSecrets();
  }

  /**
   * Verify access token with proper error handling
   */
  verifyToken(token: string): DecodedJWTPayload | null {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET, {
        issuer: 'smartcollab',
        audience: 'smartcollab-users',
      }) as DecodedJWTPayload;

      // Validate required payload fields
      if (!decoded.userId || !decoded.username || !decoded.email) {
        console.error('Invalid token payload: missing required fields');
        return null;
      }

      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        console.warn('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        console.error('Invalid token:', error.message);
      } else {
        console.error('Token verification failed:', error);
      }
      return null;
    }
  }

  /**
   * Verify refresh token with proper error handling
   */
  verifyRefreshToken(token: string): DecodedJWTPayload | null {
    try {
      const decoded = jwt.verify(token, this.JWT_REFRESH_SECRET, {
        issuer: 'smartcollab',
        audience: 'smartcollab-refresh',
      }) as DecodedJWTPayload;

      // Validate required payload fields
      if (!decoded.userId || !decoded.username || !decoded.email) {
        console.error('Invalid refresh token payload: missing required fields');
        return null;
      }

      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        console.warn('Refresh token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        console.error('Invalid refresh token:', error.message);
      } else {
        console.error('Refresh token verification failed:', error);
      }
      return null;
    }
  }

  /**
   * Register a new user with comprehensive validation
   */
  async register(data: RegisterData): Promise<AuthResponse> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Check if user already exists
      const existingUser = await client.query(
        'SELECT id FROM users WHERE username = $1 OR email = $2',
        [data.username, data.email]
      );

      if (existingUser.rows.length > 0) {
        throw new Error('Username or email already exists');
      }

      // Hash password
      const passwordHash = await this.hashPassword(data.password);

      // Create user
      const result = await client.query(
        `INSERT INTO users (username, email, password_hash, avatar_url, status, preferences)
                 VALUES ($1, $2, $3, $4, 'offline', '{}') RETURNING id, username, email, avatar_url, status, last_activity, 
                   productivity_score, preferences, created_at, updated_at`,
        [data.username, data.email, passwordHash, data.avatar_url || null]
      );

      const user: User = result.rows[0];

      // Generate tokens
      const tokenPayload: TokenPayload = {
        userId: user.id,
        username: user.username,
        email: user.email,
      };

      const token = this.generateToken(tokenPayload);
      const refreshToken = this.generateRefreshToken(tokenPayload);

      // Store refresh token in Redis
      if (redisClient) {
        try {
          await redisClient.setex(
            `refresh_token:${user.id}`,
            7 * 24 * 60 * 60, // 7 days
            refreshToken
          );
        } catch (redisError) {
          console.warn('Failed to store refresh token in Redis:', redisError);
        }
      }

      await client.query('COMMIT');

      console.log(`✅ User registered successfully: ${user.username} (${user.email})`);

      return { user, token, refreshToken };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Registration failed:', error);

      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Registration failed');
    } finally {
      client.release();
    }
  }

  /**
   * Login user with comprehensive validation
   */
  async login(data: LoginData): Promise<AuthResponse> {
    const client = await pgPool.connect();

    try {
      // Find user by email
      const result = await client.query(
        `SELECT id,
                        username,
                        email,
                        password_hash,
                        avatar_url,
                        status,
                        last_activity,
                        productivity_score,
                        preferences,
                        created_at,
                        updated_at
                 FROM users
                 WHERE email = $1`,
        [data.email]
      );

      if (result.rows.length === 0) {
        throw new Error('Invalid email or password');
      }

      const userRow = result.rows[0];

      // Verify password
      const isValidPassword = await this.verifyPassword(data.password, userRow.password_hash);
      if (!isValidPassword) {
        throw new Error('Invalid email or password');
      }

      // Update last activity
      await client.query('UPDATE users SET last_activity = NOW(), status = $1 WHERE id = $2', [
        'online',
        userRow.id,
      ]);

      // Prepare user object (exclude password_hash)
      const user: User = {
        id: userRow.id,
        username: userRow.username,
        email: userRow.email,
        avatar_url: userRow.avatar_url,
        status: 'online',
        last_activity: new Date(),
        productivity_score: userRow.productivity_score,
        preferences: userRow.preferences,
        created_at: userRow.created_at,
        updated_at: userRow.updated_at,
      };

      // Generate tokens
      const tokenPayload: TokenPayload = {
        userId: user.id,
        username: user.username,
        email: user.email,
      };

      const token = this.generateToken(tokenPayload);
      const refreshToken = this.generateRefreshToken(tokenPayload);

      // Store refresh token in Redis
      if (redisClient) {
        try {
          await redisClient.setex(
            `refresh_token:${user.id}`,
            7 * 24 * 60 * 60, // 7 days
            refreshToken
          );
        } catch (redisError) {
          console.warn('Failed to store refresh token in Redis:', redisError);
        }
      }

      console.log(`✅ User logged in successfully: ${user.username} (${user.email})`);

      return { user, token, refreshToken };
    } catch (error) {
      console.error('Login failed:', error);

      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Login failed');
    } finally {
      client.release();
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string): Promise<{ token: string; refreshToken: string }> {
    try {
      // Verify refresh token
      const payload = this.verifyRefreshToken(refreshToken);
      if (!payload) {
        throw new Error('Invalid refresh token');
      }

      // Verify user still exists
      const result = await pgPool.query(
        'SELECT id, username, email FROM users WHERE id = $1 AND email = $2',
        [payload.userId, payload.email]
      );

      if (result.rows.length === 0) {
        throw new Error('User not found');
      }

      // Check if refresh token exists in Redis
      if (redisClient) {
        try {
          const storedToken = await redisClient.get(`refresh_token:${payload.userId}`);
          if (storedToken !== refreshToken) {
            throw new Error('Refresh token not found or invalid');
          }
        } catch (redisError) {
          console.warn('Redis check failed during token refresh:', redisError);
        }
      }

      // Generate new tokens
      const newPayload: TokenPayload = {
        userId: payload.userId,
        username: payload.username,
        email: payload.email,
      };

      const newToken = this.generateToken(newPayload);
      const newRefreshToken = this.generateRefreshToken(newPayload);

      // Store new refresh token
      if (redisClient) {
        try {
          await redisClient.setex(
            `refresh_token:${payload.userId}`,
            7 * 24 * 60 * 60, // 7 days
            newRefreshToken
          );
        } catch (redisError) {
          console.warn('Failed to store new refresh token in Redis:', redisError);
        }
      }

      console.log(`✅ Token refreshed for user: ${payload.username}`);

      return { token: newToken, refreshToken: newRefreshToken };
    } catch (error) {
      console.error('Token refresh failed:', error);

      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Token refresh failed');
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | null> {
    try {
      const result = await pgPool.query(
        `SELECT id,
                        username,
                        email,
                        avatar_url,
                        status,
                        last_activity,
                        productivity_score,
                        preferences,
                        created_at,
                        updated_at
                 FROM users
                 WHERE id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0] as User;
    } catch (error) {
      console.error('Failed to get user by ID:', error);
      return null;
    }
  }

  /**
   * Logout user (update status and remove refresh token)
   */
  async logout(userId: string): Promise<boolean> {
    try {
      // Update user status
      const result = await pgPool.query(
        'UPDATE users SET status = $1, last_activity = NOW() WHERE id = $2',
        ['offline', userId]
      );

      // Remove refresh token from Redis
      if (redisClient) {
        try {
          await redisClient.del(`refresh_token:${userId}`);
        } catch (redisError) {
          console.warn('Failed to remove refresh token from Redis:', redisError);
        }
      }

      const success = result.rowCount ? result.rowCount > 0 : false;
      if (success) {
        console.log(`✅ User logged out: ${userId}`);
      }

      return success;
    } catch (error) {
      console.error('Logout failed:', error);
      return false;
    }
  }

  /**
   * Generate password reset token
   */
  async generatePasswordResetToken(email: string): Promise<string> {
    try {
      const userResult = await pgPool.query(
        'SELECT id, username, email FROM users WHERE email = $1',
        [email]
      );

      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const user = userResult.rows[0];

      // Generate reset token (expires in 1 hour)
      const resetPayload: TokenPayload = {
        userId: user.id,
        username: user.username,
        email: user.email,
      };

      const resetToken = jwt.sign({ ...resetPayload, type: 'password_reset' }, this.JWT_SECRET, {
        expiresIn: '1h',
      });

      // Store reset token in Redis with expiration
      if (redisClient) {
        try {
          await redisClient.setex(
            `password_reset:${user.id}`,
            3600, // 1 hour
            resetToken
          );
        } catch (redisError) {
          console.warn('Failed to store password reset token in Redis:', redisError);
        }
      }

      console.log(`🔑 Password reset token generated for: ${user.email}`);
      return resetToken;
    } catch (error) {
      console.error('Error generating password reset token:', error);
      throw error;
    }
  }

  /**
   * Verify password reset token
   */
  async verifyPasswordResetToken(token: string): Promise<{ userId: string; email: string } | null> {
    try {
      // Verify JWT token
      const decoded = jwt.verify(token, this.JWT_SECRET) as any;

      if (decoded.type !== 'password_reset') {
        throw new Error('Invalid token type');
      }

      // Check if token exists in Redis
      if (redisClient) {
        try {
          const storedToken = await redisClient.get(`password_reset:${decoded.userId}`);
          if (storedToken !== token) {
            throw new Error('Token not found or expired');
          }
        } catch (redisError) {
          console.warn('Redis check failed during password reset verification:', redisError);
        }
      }

      return {
        userId: decoded.userId,
        email: decoded.email,
      };
    } catch (error) {
      console.error('Password reset token verification failed:', error);
      return null;
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Verify reset token
      const tokenData = await this.verifyPasswordResetToken(token);
      if (!tokenData) {
        throw new Error('Invalid or expired reset token');
      }

      // Hash new password
      const passwordHash = await this.hashPassword(newPassword);

      // Update password
      const result = await client.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [passwordHash, tokenData.userId]
      );

      if (result.rowCount === 0) {
        throw new Error('User not found');
      }

      // Remove reset token from Redis
      if (redisClient) {
        try {
          await redisClient.del(`password_reset:${tokenData.userId}`);
        } catch (redisError) {
          console.warn('Failed to remove password reset token from Redis:', redisError);
        }
      }

      await client.query('COMMIT');

      console.log(`✅ Password reset successfully for user: ${tokenData.email}`);
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Password reset failed:', error);
      return false;
    } finally {
      client.release();
    }
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<User | null> {
    try {
      const result = await pgPool.query(
        `SELECT id,
                        username,
                        email,
                        avatar_url,
                        status,
                        last_activity,
                        productivity_score,
                        preferences,
                        created_at,
                        updated_at
                 FROM users
                 WHERE email = $1`,
        [email]
      );

      return result.rows.length > 0 ? (result.rows[0] as User) : null;
    } catch (error) {
      console.error('Failed to get user by email:', error);
      return null;
    }
  }

  /**
   * Update user preferences
   */
  async updateUserPreferences(
    userId: string,
    preferences: Record<string, any>
  ): Promise<User | null> {
    try {
      const result = await pgPool.query(
        'UPDATE users SET preferences = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
        [JSON.stringify(preferences), userId]
      );

      return result.rows.length > 0 ? (result.rows[0] as User) : null;
    } catch (error) {
      console.error('Failed to update user preferences:', error);
      return null;
    }
  }

  /**
   * Get user preferences
   */
  async getUserPreferences(userId: string): Promise<Record<string, any>> {
    try {
      const result = await pgPool.query('SELECT preferences FROM users WHERE id = $1', [userId]);

      return result.rows[0]?.preferences || {};
    } catch (error) {
      console.error('Failed to get user preferences:', error);
      return {};
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Build dynamic update query
      const fields = Object.keys(updates).filter(key => key !== 'id');
      const values = fields.map(field => updates[field as keyof User]);
      const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');

      if (fields.length === 0) {
        throw new Error('No fields to update');
      }

      const result = await client.query(
        `UPDATE users
                 SET ${setClause},
                     updated_at = NOW()
                 WHERE id = $1 RETURNING id, username, email, avatar_url, status, last_activity,
                   productivity_score, preferences, created_at, updated_at`,
        [userId, ...values]
      );

      if (result.rows.length === 0) {
        throw new Error('User not found');
      }

      await client.query('COMMIT');

      console.log(`✅ Profile updated for user: ${userId}`);
      return result.rows[0] as User;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Profile update failed:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Refresh access token by user ID (for controller compatibility)
   */
  async refreshAccessToken(userId: string): Promise<string> {
    try {
      // Get stored refresh token from Redis
      if (!redisClient) {
        throw new Error('Redis not available for token refresh');
      }

      const storedToken = await redisClient.get(`refresh_token:${userId}`);
      if (!storedToken) {
        throw new Error('Refresh token not found');
      }

      // Use existing refreshToken method
      const result = await this.refreshToken(storedToken as string);
      return result.token;
    } catch (error) {
      console.error('Access token refresh failed:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  /**
   * Send password reset email (placeholder implementation)
   */
  async sendPasswordResetEmail(email: string, resetToken: string): Promise<void> {
    try {
      // For now, just log the reset link (implement actual email sending later)
      const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

      console.log(`📧 Password reset email would be sent to: ${email}`);
      console.log(`🔗 Reset URL: ${resetUrl}`);

      // TODO: Implement actual email sending with SendGrid, AWS SES, etc.
      console.log(`✅ Password reset email prepared for: ${email}`);
    } catch (error) {
      console.error('Error sending password reset email:', error);
      throw new Error('Failed to send password reset email');
    }
  }

  /**
   * Validate JWT configuration on service initialization
   */
  private validateSecrets(): void {
    if (!this.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable is required');
    }
    if (!this.JWT_REFRESH_SECRET) {
      throw new Error('JWT_REFRESH_SECRET environment variable is required');
    }
    if (this.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long');
    }
    if (this.JWT_REFRESH_SECRET.length < 32) {
      throw new Error('JWT_REFRESH_SECRET must be at least 32 characters long');
    }
    if (this.JWT_SECRET === this.JWT_REFRESH_SECRET) {
      throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be different');
    }

    console.log('✅ JWT secrets validated successfully');
  }

  /**
   * Hash password with bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    try {
      return await bcrypt.hash(password, this.SALT_ROUNDS);
    } catch (error) {
      console.error('Password hashing failed:', error);
      throw new Error('Failed to hash password');
    }
  }

  /**
   * Verify password against hash
   */
  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      console.error('Password verification failed:', error);
      return false;
    }
  }

  /**
   * Generate access token
   * Note: TypeScript 5.3.3 has strict JWT types, using @ts-ignore for compatibility
   */
  private generateToken(payload: TokenPayload): string {
    try {
      // @ts-ignore - TypeScript strict mode issue with jwt.sign overloads
      return jwt.sign(payload, this.JWT_SECRET, {
        expiresIn: this.JWT_EXPIRES_IN,
        issuer: 'smartcollab',
        audience: 'smartcollab-users',
      });
    } catch (error) {
      console.error('Token generation failed:', error);
      throw new Error('Failed to generate access token');
    }
  }

  /**
   * Generate refresh token
   * Note: TypeScript 5.3.3 has strict JWT types, using @ts-ignore for compatibility
   */
  private generateRefreshToken(payload: TokenPayload): string {
    try {
      // @ts-ignore - TypeScript strict mode issue with jwt.sign overloads
      return jwt.sign(payload, this.JWT_REFRESH_SECRET, {
        expiresIn: this.JWT_REFRESH_EXPIRES_IN,
        issuer: 'smartcollab',
        audience: 'smartcollab-refresh',
      });
    } catch (error) {
      console.error('Refresh token generation failed:', error);
      throw new Error('Failed to generate refresh token');
    }
  }
}

// Export singleton instance
export default new AuthService();
