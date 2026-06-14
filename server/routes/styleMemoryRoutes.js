import express from 'express';
import { getStyleMemories, importStyleMemories } from '../controllers/styleMemoryController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authMiddleware, getStyleMemories);
router.post('/import', authMiddleware, importStyleMemories);

export default router;
