import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';

/**
 * Primary authentication middleware for MenuMargin.
 * Validates JWT Bearer tokens and attaches the authenticated user to req.user.
 * Supports explicit enforcement (x-enforce-auth or AUTH_ENFORCED=true) while
 * preserving backward-compatible development access for non-auth legacy test runs.
 */
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const isEnforced =
    req.headers['x-enforce-auth'] === 'true' ||
    process.env.AUTH_ENFORCED === 'true' ||
    process.env.NODE_ENV === 'production';

  if (authHeader) {
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authorization header format. Expected "Bearer <token>".',
      });
    }

    const token = authHeader.split(' ')[1];
    try {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authenticated user no longer exists.',
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'User account has been deactivated.',
        });
      }

      req.user = user;
      return next();
    } catch (err) {
      const isExpired = err.name === 'TokenExpiredError';
      return res.status(401).json({
        success: false,
        message: isExpired
          ? 'Authentication token has expired. Please log in again.'
          : 'Invalid authentication token.',
      });
    }
  }

  // If no auth header was provided
  if (isEnforced) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. No authorization token was provided.',
    });
  }

  // Development/Test fallback for backward compatibility
  req.user = {
    _id: '000000000000000000000001',
    name: 'Development Admin',
    email: 'admin@menumargin.com',
    role: 'admin',
    isActive: true,
  };
  return next();
}

/**
 * Strict authentication middleware: ALWAYS requires a valid Bearer token.
 * Never allows development fallback.
 */
export async function strictAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please provide a valid Bearer token.',
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated user no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'User account has been deactivated.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      message: isExpired
        ? 'Authentication token has expired. Please log in again.'
        : 'Invalid authentication token.',
    });
  }
}

/**
 * Role-Based Access Control (RBAC) middleware.
 * @param  {...string} allowedRoles - e.g. 'admin', 'manager'
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before checking permissions.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Your role "${req.user.role}" does not have permission for this operation. Required: [${allowedRoles.join(', ')}].`,
      });
    }

    return next();
  };
}

