import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'menumargin_super_secret_jwt_key_2026_ci_grade_secure';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Signs a cryptographically secure JWT token for a user.
 * @param {object} user - User document or payload
 * @returns {string} Signed JWT
 */
export function signToken(user) {
  const payload = {
    id: user._id ? user._id.toString() : user.id,
    email: user.email,
    role: user.role || 'manager',
    name: user.name,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    algorithm: 'HS256',
  });
}

/**
 * Verifies and decodes a JWT token.
 * Throws JsonWebTokenError or TokenExpiredError on failure.
 * @param {string} token
 * @returns {object} Decoded token payload
 */
export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

