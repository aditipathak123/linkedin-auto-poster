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

const buildErrors = (activity) => {
  return Object.entries(activity)
    .filter(([, value]) => value?.error)
    .map(([platform, value]) => ({
      platform,
      message: value.error,
    }));
};

export const getActivity = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const [github, leetcode, codeforces, codechef] = await Promise.all([
      safeFetch('github', () => githubService.getGithubActivity(user.githubUsername)),
      safeFetch('leetcode', () => leetcodeService.getLeetcodeActivity(user.leetcodeUsername)),
      safeFetch('codeforces', () => codeforcesService.getCodeforcesActivity(user.codeforcesHandle)),
      safeFetch('codechef', () => codechefService.getCodechefActivity(user.codechefUsername)),
    ]);

    const activity = { github, leetcode, codeforces, codechef };

    res.json({
      ...activity,
      meta: {
        fetchedAt: new Date().toISOString(),
        connected: {
          github: Boolean(user.githubUsername),
          leetcode: Boolean(user.leetcodeUsername),
          codeforces: Boolean(user.codeforcesHandle),
          codechef: Boolean(user.codechefUsername),
        },
        handles: {
          github: user.githubUsername || '',
          leetcode: user.leetcodeUsername || '',
          codeforces: user.codeforcesHandle || '',
          codechef: user.codechefUsername || '',
        },
        errors: buildErrors(activity),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const testLeetcodeActivity = async (req, res) => {
  try {
    const username = leetcodeService.normalizeLeetcodeUsername(req.query.username || req.query.url || req.body?.username);

    if (!username) {
      return res.status(400).json({ message: 'LeetCode username or profile URL is required' });
    }

    const leetcode = await leetcodeService.getLeetcodeActivity(username);
    res.json({
      username,
      leetcode,
    });
  } catch (error) {
    const status = error.response?.status;
    const leetcodeMessage =
      status === 400
        ? 'LeetCode rejected the request. Check that the username/profile URL is correct and public.'
        : error.message;

    res.status(502).json({ message: `Could not fetch LeetCode activity: ${leetcodeMessage}` });
  }
};

const platformTesters = {
  github: {
    normalize: githubService.normalizeGithubUsername,
    fetch: githubService.getGithubActivity,
    label: 'GitHub',
  },
  leetcode: {
    normalize: leetcodeService.normalizeLeetcodeUsername,
    fetch: leetcodeService.getLeetcodeActivity,
    label: 'LeetCode',
  },
  codeforces: {
    normalize: codeforcesService.normalizeCodeforcesHandle,
    fetch: codeforcesService.getCodeforcesActivity,
    label: 'Codeforces',
  },
  codechef: {
    normalize: codechefService.normalizeCodechefUsername,
    fetch: codechefService.getCodechefActivity,
    label: 'CodeChef',
  },
};

export const testPlatformActivity = async (req, res) => {
  try {
    const platform = String(req.params.platform || '').toLowerCase();
    const tester = platformTesters[platform];

    if (!tester) {
      return res.status(400).json({ message: 'Unsupported platform' });
    }

    const handle = tester.normalize(req.query.username || req.query.url || req.body?.username);

    if (!handle) {
      return res.status(400).json({ message: `${tester.label} username or profile URL is required` });
    }

    const activity = await tester.fetch(handle);

    if (activity?.error) {
      return res.status(502).json({
        message: `Could not fetch ${tester.label} activity: ${activity.error}`,
      });
    }

    res.json({
      platform,
      username: activity.username || activity.handle || handle,
      activity,
    });
  } catch (error) {
    const status = error.response?.status;
    const message =
      status === 404
        ? 'Profile was not found. Check username/profile URL.'
        : status === 403
          ? 'GitHub blocked the request or rate limit was reached. Add GITHUB_TOKEN in server/.env, restart server, then test again.'
        : error.response?.data?.comment || error.response?.data?.message || error.message;

    res.status(502).json({ message: `Could not fetch platform activity: ${message}` });
  }
};
