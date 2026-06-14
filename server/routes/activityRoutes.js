import express from 'express';
import { getActivity, testLeetcodeActivity, testPlatformActivity } from '../controllers/activityController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authMiddleware, getActivity);
router.get('/test/:platform', authMiddleware, testPlatformActivity);
router.get('/leetcode', authMiddleware, testLeetcodeActivity);

export default router;
