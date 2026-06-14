import StyleMemory from '../models/StyleMemory.js';
import env from '../config/env.js';

const EMBEDDING_MODEL = 'text-embedding-004';

const normalizeText = (value = '') => value.trim().replace(/\s+/g, ' ');

const cosineSimilarity = (left = [], right = []) => {
  if (!left.length || !right.length || left.length !== right.length) {
    return 0;
  }

  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  if (!leftMagnitude || !rightMagnitude) {
    return 0;
  }

  return dot / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
};

const generateEmbedding = async (text) => {
  if (!env.gemini.apiKey) {
    return [];
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${env.gemini.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: {
          parts: [{ text }],
        },
      }),
    }
  );

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.embedding?.values || [];
};

const extractTags = (content) => {
  return [...new Set(content.match(/#[A-Za-z0-9_]+/g) || [])].slice(0, 12);
};

const createMemory = async (userId, content, options = {}) => {
  const normalized = normalizeText(content);

  if (!normalized) {
    throw new Error('Post content is required');
  }

  const embedding = await generateEmbedding(normalized);

  return StyleMemory.create({
    userId,
    content: normalized,
    source: options.source || 'manual-linkedin-post',
    embedding,
    tags: extractTags(normalized),
    postedAt: options.postedAt,
  });
};

const importMemories = async (userId, posts = []) => {
  const contents = posts
    .map((post) => (typeof post === 'string' ? post : post?.content))
    .map(normalizeText)
    .filter(Boolean);

  const imported = [];

  for (const content of contents) {
    imported.push(await createMemory(userId, content));
  }

  return imported;
};

const listMemories = async (userId) => {
  return StyleMemory.find({ userId }).sort({ createdAt: -1 }).limit(50);
};

const findRelevantMemories = async (userId, query, limit = 3) => {
  const memories = await StyleMemory.find({ userId }).sort({ createdAt: -1 }).limit(80);

  if (!memories.length) {
    return [];
  }

  const queryEmbedding = await generateEmbedding(query);

  if (queryEmbedding.length) {
    return memories
      .map((memory) => ({
        memory,
        score: cosineSimilarity(queryEmbedding, memory.embedding || []),
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, limit)
      .map((item) => item.memory);
  }

  return memories.slice(0, limit);
};

const buildStyleContext = (memories = []) => {
  if (!memories.length) {
    return '';
  }

  const examples = memories
    .map((memory, index) => `Example ${index + 1}: ${memory.content}`)
    .join('\n\n');

  return [
    'Use these previous LinkedIn posts as writing-style references.',
    'Match the user tone, structure, length preference, and hashtag style.',
    'Do not copy exact sentences or fake old achievements.',
    '',
    examples,
  ].join('\n');
};

export default {
  buildStyleContext,
  createMemory,
  findRelevantMemories,
  importMemories,
  listMemories,
};
