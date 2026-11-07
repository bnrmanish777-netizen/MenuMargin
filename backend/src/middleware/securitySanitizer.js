import mongoose from 'mongoose';

/**
 * Recursively scans an object for MongoDB query operators ($gt, $ne, $where, etc.)
 * or keys containing periods (which could attempt prototype pollution / nested property injection).
 * @param {any} value
 * @returns {boolean} true if dangerous operator found
 */
function hasMongoOperators(value) {
  if (!value || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasMongoOperators);
  }

  for (const key of Object.keys(value)) {
    if (key.includes('$') || key.includes('.')) {
      return true;
    }
    if (hasMongoOperators(value[key])) {
      return true;
    }
  }

  return false;
}

/**
 * Middleware: Mitigates NoSQL Injection attacks.
 * Rejects any request payload or query parameter containing MongoDB operator injections.
 */
export function sanitizeNoSql(req, res, next) {
  if (hasMongoOperators(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Malicious payload detected: Query operators are not permitted in request body.',
    });
  }

  if (hasMongoOperators(req.query)) {
    return res.status(400).json({
      success: false,
      message: 'Malicious query string detected: Query operators are not permitted in URL query.',
    });
  }

  return next();
}

/**
 * Middleware: Validates that any URL route parameter named 'id' or ending with 'Id'
 * is a valid 24-character hexadecimal MongoDB ObjectId.
 * Prevents Mongoose CastError or unhandled database driver exceptions.
 */
export function validateObjectIdParams(req, res, next) {
  for (const [paramName, paramValue] of Object.entries(req.params)) {
    if (paramName === 'id' || paramName.toLowerCase().endsWith('id')) {
      if (paramValue && !mongoose.Types.ObjectId.isValid(paramValue)) {
        return res.status(400).json({
          success: false,
          message: `Invalid identifier format for parameter "${paramName}": "${paramValue}". Expected 24-character hex ObjectId.`,
        });
      }
    }
  }
  return next();
}
