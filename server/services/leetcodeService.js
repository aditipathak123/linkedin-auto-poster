import axios from 'axios';

export const normalizeLeetcodeUsername = (value = '') => {
  const input = String(value).trim();
  if (!input) return '';

  const match = input.match(/leetcode\.com\/(?:u\/|profile\/)?([^/?#\s]+)/i);
  if (match?.[1]) {
    return decodeURIComponent(match[1]).replace(/\/$/, '');
  }

  return input
    .replace(/^@/, '')
    .replace(/\/$/, '')
    .trim();
};

const getLeetcodeActivity = async (username) => {
  const normalizedUsername = normalizeLeetcodeUsername(username);
  if (!normalizedUsername) return { solved: 0, languages: [], username: '' };

  const query = `query userProfileCalendar($username: String!) {
    matchedUser(username: $username) {
      username
      languageProblemCount {
        languageName
        problemsSolved
      }
    }
    recentAcSubmissionList(username: $username, limit: 30) {
      title
      titleSlug
      timestamp
    }
  }`;

  const response = await axios.post(
    'https://leetcode.com/graphql/',
    { query, variables: { username: normalizedUsername } },
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Referer: `https://leetcode.com/u/${normalizedUsername}/`,
        Origin: 'https://leetcode.com',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
      },
      timeout: 12000,
    }
  );

  const matchedUser = response.data?.data?.matchedUser;

  if (!matchedUser) {
    throw new Error(`LeetCode username "${normalizedUsername}" not found`);
  }

  const submissions = response.data?.data?.recentAcSubmissionList || [];
  const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const solvedProblems = new Set();
  const languages = (matchedUser.languageProblemCount || [])
    .filter((item) => item.problemsSolved > 0)
    .sort((left, right) => right.problemsSolved - left.problemsSolved)
    .slice(0, 5)
    .map((item) => item.languageName);

  submissions.forEach((submission) => {
    const date = new Date(Number(submission.timestamp) * 1000).getTime();
    if (date < since) return;
    solvedProblems.add(submission.title);
  });

  return {
    solved: solvedProblems.size,
    languages,
    username: matchedUser.username || normalizedUsername,
    recentAcceptedProblems: Array.from(solvedProblems).slice(0, 10),
  };
};

export default { getLeetcodeActivity, normalizeLeetcodeUsername };
