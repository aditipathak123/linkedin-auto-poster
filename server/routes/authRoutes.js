import express from 'express';
import { getMe, logout, linkedinAuth, linkedinCallback, updateSettings } from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import env from '../config/env.js';

const router = express.Router();

const requireLinkedInConfig = (req, res, next) => {
  if (
    env.linkedin.clientId &&
    env.linkedin.clientSecret &&
    env.linkedin.callbackUrl
  ) {
    return next();
  }

  return res.status(503).json({
    message: 'LinkedIn login is not configured. Set LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, and LINKEDIN_CALLBACK_URL.',
  });
};

router.get('/linkedin', requireLinkedInConfig, linkedinAuth);
router.get('/linkedin/callback', requireLinkedInConfig, linkedinCallback);
router.get('/me', authMiddleware, getMe);
router.put('/settings', authMiddleware, updateSettings);
router.get('/logout', logout);

export default router;
