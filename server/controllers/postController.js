import Post from '../models/Post.js';
import linkedinService from '../services/linkedinService.js';
import aiService from '../services/aiService.js';
import githubService from '../services/githubService.js';
import leetcodeService from '../services/leetcodeService.js';
import codeforcesService from '../services/codeforcesService.js';
import codechefService from '../services/codechefService.js';

const emptyActivity = {
  github: { commits: 0, prs: 0 },
  leetcode: { solved: 0, languages: [], username: '' },
  codeforces: { rating: null, contestsThisWeek: 0, problemsSolved: 0 },
  codechef: { rating: null, stars: null },
};

const safeFetch = async (key, fetcher) => {
  try {
    return await fetcher();
  } catch (error) {
    return {
      ...emptyActivity[key],
      error: error.message,
    };
  }
};

const collectActivityData = async (user, activityData) => {
  if (activityData) {
    return activityData;
  }

  const [github, leetcode, codeforces, codechef] = await Promise.all([
    safeFetch('github', () => githubService.getGithubActivity(user.githubUsername)),
    safeFetch('leetcode', () => leetcodeService.getLeetcodeActivity(user.leetcodeUsername)),
    safeFetch('codeforces', () => codeforcesService.getCodeforcesActivity(user.codeforcesHandle)),
    safeFetch('codechef', () => codechefService.getCodechefActivity(user.codechefUsername)),
  ]);

  return { github, leetcode, codeforces, codechef };
};

export const generatePost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const activityData = await collectActivityData(user, req.body.activityData);
    const { content, feedbackMessage, feedbackScore } = await aiService.generatePost(activityData, {
      userId: user._id,
    });

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const post = await Post.create({
      userId: user._id,
      content,
      feedbackMessage,
      feedbackScore,
      weekStart,
      status: 'pending',
    });

    if (user.postingMode === 'auto-post') {
      await linkedinService.publishPost(user.accessToken, post.content, post.mediaUrl, user.linkedinId);
      post.status = 'published';
      await post.save();
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getHistory = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const posts = await Post.find({ userId: user._id }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPendingPosts = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const posts = await Post.find({ userId: user._id, status: 'pending' }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const approvePost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    await linkedinService.publishPost(user.accessToken, post.content, post.mediaUrl, user.linkedinId);
    post.status = 'published';
    await post.save();

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const skipPost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.status = 'skipped';
    await post.save();

    res.json(post);
  } catch (error) {
    const status = error.message?.includes('GEMINI_API_KEY') ? 400 : 500;
    res.status(status).json({ message: error.message });
  }
};

export const updatePostContent = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const content = String(req.body.content || '').trim();

    if (!content) {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending posts can be edited' });
    }

    post.content = content;
    post.feedbackMessage = 'Manual edit saved. Review the final version before publishing.';
    await post.save();

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const regeneratePost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const activityData = await collectActivityData(user, req.body.activityData);
    const { content, feedbackMessage, feedbackScore } = await aiService.generatePost(activityData, {
      userId: user._id,
    });

    post.content = content;
    post.feedbackMessage = feedbackMessage;
    post.feedbackScore = feedbackScore;
    post.status = 'pending';
    await post.save();

    res.json(post);
  } catch (error) {
    const status = error.message?.includes('GEMINI_API_KEY') ? 400 : 500;
    res.status(status).json({ message: error.message });
  }
};

export const restorePost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (!['skipped', 'archived'].includes(post.status)) {
      return res.status(400).json({ message: 'Only skipped or archived posts can be restored' });
    }

    post.status = 'pending';
    await post.save();

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const archivePost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.status = 'archived';
    await post.save();

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deletePost = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const post = await Post.findOne({ _id: id, userId: user._id });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (!['skipped', 'archived'].includes(post.status)) {
      return res.status(400).json({ message: 'Only skipped or archived posts can be deleted' });
    }

    await post.deleteOne();

    res.json({ message: 'Post deleted', id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
