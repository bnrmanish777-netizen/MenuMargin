import express from 'express';
import {
  register,
  login,
  getMe,
  logout,
  getUserById,
  updateUserById,
  listUsers,
} from '../controllers/authController.js';
import { strictAuth, authorize } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public authentication endpoints with brute force rate limiting
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);

// Protected user profile & account management
router.get('/me', strictAuth, getMe);
router.get('/users', strictAuth, authorize('admin'), listUsers);
router.get('/users/:id', strictAuth, getUserById);
router.put('/users/:id', strictAuth, updateUserById);

export default router;
