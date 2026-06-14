import { runLinkedInAutoPosterWorkflow } from '../agents/linkedinAutoPoster/index.js';
import env from '../config/env.js';
import styleMemoryService from './styleMemoryService.js';

const scorePost = (content) => {
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const paragraphCount = content.split(/\n\s*\n/).filter(Boolean).length;
  const lengthScore = wordCount >= 100 ? 3 : 1;
  const structureScore = paragraphCount >= 3 ? 3 : 1;
  const hashtagScore = content.includes('#') ? 2 : 1;
  const toneScore = 2;

  return Math.min(10, lengthScore + structureScore + hashtagScore + toneScore);
};

const generatePost = async (activityData = {}, options = {}) => {
  if (!env.gemini.apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add it in server/.env to generate AI posts.');
  }

  const styleQuery = JSON.stringify({
    activityData,
    codingStats: options.codingStats,
    projectUpdates: options.projectUpdates,
  });
  const styleMemories = options.userId
    ? await styleMemoryService.findRelevantMemories(options.userId, styleQuery)
    : [];
  const styleContext = styleMemoryService.buildStyleContext(styleMemories);

  const workflow = await runLinkedInAutoPosterWorkflow({
    activityData,
    codingStats: options.codingStats,
    projectUpdates: options.projectUpdates,
    styleContext,
    publishMode: 'approval',
  });

  const feedbackScore = scorePost(workflow.finalPost);

  return {
    content: workflow.finalPost,
    feedbackMessage: `Gemini agent workflow completed. Found ${workflow.analysis.achievements.length} achievement(s), used ${styleMemories.length} style reference(s), optimized the post, and generated ${workflow.hashtags.length} hashtag(s).`,
    feedbackScore,
    workflow,
  };
};

export default { generatePost };
