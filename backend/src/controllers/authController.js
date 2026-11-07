import User from '../models/User.js';
import { signToken } from '../utils/token.js';
import { registerUserSchema, loginUserSchema } from '../utils/validationSchemas.js';

/**
 * POST /api/auth/register
 * Registers a new user account with hashed password and generates a JWT.
 */
export async function register(req, res, next) {
  try {
    const validatedData = registerUserSchema.parse(req.body);

    const existingUser = await User.findOne({ email: validatedData.email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: `An account with email "${validatedData.email}" already exists.`,
      });
    }

    const newUser = await User.create(validatedData);
    const token = signToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: newUser.toPublicJSON(),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        message: err.errors[0]?.message || 'Invalid user input.',
        errors: err.errors,
      });
    }
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Validates credentials, checks password hash, updates lastLogin, and returns a JWT.
 */
export async function login(req, res, next) {
  try {
    const validatedData = loginUserSchema.parse(req.body);

    // Explicitly select password field which is hidden by default
    const user = await User.findOne({ email: validatedData.email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact an administrator.',
      });
    }

    const isMatch = await user.comparePassword(validatedData.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        message: err.errors[0]?.message || 'Invalid email or password format.',
        errors: err.errors,
      });
    }
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Retrieves the currently authenticated user's profile.
 */
export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toPublicJSON ? req.user.toPublicJSON() : req.user,
  });
}

/**
 * GET /api/auth/users/:id
 * Retrieves a user record. Enforces ownership: users can only access their own record unless Admin.
 */
export async function getUserById(req, res, next) {
  try {
    const { id } = req.params;
    const callerId = req.user._id ? req.user._id.toString() : req.user.id;
    const isOwner = callerId === id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You are not authorized to view another user's account records.",
      });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: `User not found with ID: ${id}`,
      });
    }

    return res.status(200).json({
      success: true,
      user: targetUser.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/auth/users/:id
 * Updates a user profile. Enforces ownership: callers can only update their own account unless Admin.
 */
export async function updateUserById(req, res, next) {
  try {
    const { id } = req.params;
    const callerId = req.user._id ? req.user._id.toString() : req.user.id;
    const isOwner = callerId === id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You are not authorized to modify another user's account.",
      });
    }

    const body = req.body || {};

    // Non-admins cannot elevate their own role
    if (body.role && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Only administrators can modify account roles.',
      });
    }

    const allowedUpdates = {};
    if (body.name) allowedUpdates.name = body.name.trim();
    if (isAdmin && body.role) allowedUpdates.role = body.role;
    if (isAdmin && typeof body.isActive === 'boolean') allowedUpdates.isActive = body.isActive;

    const updated = await User.findByIdAndUpdate(id, allowedUpdates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: `User not found with ID: ${id}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User profile updated successfully.',
      user: updated.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/users
 * Lists all registered user accounts (Admin only).
 */
export async function listUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: users.length,
      users: users.map((u) => u.toPublicJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/logout
 * Client-side token invalidation confirmation.
 */
export async function logout(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully. Please discard your client token.',
  });
}

/**
 * Idempotently seeds default accounts for demonstration & college evaluation.
 */
export async function seedDefaultUsers() {
  const defaultAccounts = [
    {
      name: 'Manish BNR (Admin)',
      email: 'admin@menumargin.com',
      password: 'Admin@Password123',
      role: 'admin',
    },
    {
      name: 'Restaurant Manager',
      email: 'manager@menumargin.com',
      password: 'Manager@Password123',
      role: 'manager',
    },
    {
      name: 'Executive Chef',
      email: 'chef@menumargin.com',
      password: 'Chef@Password123',
      role: 'chef',
    },
  ];

  for (const acc of defaultAccounts) {
    const exists = await User.findOne({ email: acc.email });
    if (!exists) {
      await User.create(acc);
      console.log(`  👤 Seeded default account: ${acc.email} (${acc.role})`);
    }
  }
}

