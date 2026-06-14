import cron from 'node-cron';
import env from '../config/env.js';
import User from '../models/User.js';
import Post from '../models/Post.js';
import githubService from '../services/githubService.js';
import leetcodeService from '../services/leetcodeService.js';
import codeforcesService from '../services/codeforcesService.js';
import codechefService from '../services/codechefService.js';
import aiService from '../services/aiService.js';
import linkedinService from '../services/linkedinService.js';

const minutesFromTime = (value = '21:00') => {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
};

const getDateParts = (date, timezone) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));

  return {
    dayKey: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
};

const daysBetween = (start, end) => {
  const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.floor((endUtc - startUtc) / (24 * 60 * 60 * 1000));
};

const emptyActivity = {
  github: { commits: 0, prs: 0 },
  leetcode: { solved: 0, languages: [], username: '' },
  codeforces: { rating: null, contestsThisWeek: 0, problemsSolved: 0 },
  codechef: { rating: null, stars: null, username: '' },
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

const shouldRunForUser = (user, now = new Date()) => {
  const timezone = user.postingTimezone || env.weeklyJob.timezone;
  const intervalDays = user.postingIntervalDays || 7;
  const scheduledMinutes = minutesFromTime(user.postingTime || '21:00');
  const nowParts = getDateParts(now, timezone);

  if (nowParts.minutes < scheduledMinutes) {
    return false;
  }

  if (!user.lastScheduledPostAt) {
    return true;
  }

  const lastParts = getDateParts(user.lastScheduledPostAt, timezone);

  if (lastParts.dayKey === nowParts.dayKey) {
    return false;
  }

  return daysBetween(user.lastScheduledPostAt, now) >= intervalDays;
};

const processUser = async (user) => {
  const [github, leetcode, codeforces, codechef] = await Promise.all([
    safeFetch('github', () => githubService.getGithubActivity(user.githubUsername)),
    safeFetch('leetcode', () => leetcodeService.getLeetcodeActivity(user.leetcodeUsername)),
    safeFetch('codeforces', () => codeforcesService.getCodeforcesActivity(user.codeforcesHandle)),
    safeFetch('codechef', () => codechefService.getCodechefActivity(user.codechefUsername)),
  ]);

  const activityData = { github, leetcode, codeforces, codechef };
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
    await linkedinService.publishPost(user.accessToken, content, post.mediaUrl, user.linkedinId);
    post.status = 'published';
    await post.save();
  }

  user.lastScheduledPostAt = new Date();
  await user.save();
};

const scheduledJob = () => {
  cron.schedule(
    env.weeklyJob.cron,
    async () => {
      console.log('Checking scheduled posts for LinkedIn Auto-Poster');
      try {
        const users = await User.find({});

        await Promise.all(
          users.map(async (user) => {
            try {
              if (shouldRunForUser(user)) {
                await processUser(user);
              }
            } catch (error) {
              console.error('Failed to process user in weekly job:', error.message);
            }
          })
        );
      } catch (error) {
        console.error('Weekly job failed:', error.message);
      }
    },
    {
      timezone: env.weeklyJob.timezone,
    }
  );
};

export default scheduledJob;
