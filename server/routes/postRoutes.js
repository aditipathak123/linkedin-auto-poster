import express from 'express';
import {
  generatePost,
  getHistory,
  approvePost,
  skipPost,
  updatePostContent,
  regeneratePost,
  restorePost,
  archivePost,
  deletePost,
  getPendingPosts,
} from '../controllers/postController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/generate', authMiddleware, generatePost);
router.get('/history', authMiddleware, getHistory);
router.get('/pending', authMiddleware, getPendingPosts);
router.post('/approve/:id', authMiddleware, approvePost);
router.post('/skip/:id', authMiddleware, skipPost);
router.put('/:id', authMiddleware, updatePostContent);
router.post('/regenerate/:id', authMiddleware, regeneratePost);
router.post('/restore/:id', authMiddleware, restorePost);
router.post('/archive/:id', authMiddleware, archivePost);
router.delete('/:id', authMiddleware, deletePost);

export default router;
