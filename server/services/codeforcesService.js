import axios from 'axios';

export const normalizeCodeforcesHandle = (value = '') => {
  const input = String(value).trim();
  if (!input) return '';

  const match = input.match(/codeforces\.com\/(?:profile\/)?([^/?#\s]+)/i);
  if (match?.[1]) {
    return decodeURIComponent(match[1]).replace(/^@/, '').replace(/\/$/, '');
  }

  return input.replace(/^@/, '').replace(/\/$/, '').trim();
};

const getCodeforcesActivity = async (handle) => {
  const normalizedHandle = normalizeCodeforcesHandle(handle);
  if (!normalizedHandle) return { rating: null, contestsThisWeek: 0, problemsSolved: 0, handle: '' };

  const [ratingResponse, statusResponse] = await Promise.all([
    axios.get(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(normalizedHandle)}`, { timeout: 12000 }),
    axios.get(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(normalizedHandle)}`, { timeout: 12000 }),
  ]);

  const ratingData = ratingResponse.data?.result || [];
  const statusData = statusResponse.data?.result || [];
  const rating = ratingData.length ? ratingData[ratingData.length - 1].newRating : null;

  const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let problemsSolved = 0;
  const contestIds = new Set();

  statusData.forEach((submission) => {
    const createdAt = submission.creationTimeSeconds * 1000;
    if (createdAt < since) return;
    if (submission.verdict === 'OK') {
      problemsSolved += 1;
      if (submission.contestId) contestIds.add(submission.contestId);
    }
  });

  return {
    rating,
    handle: normalizedHandle,
    contestsThisWeek: contestIds.size,
    problemsSolved,
  };
};

export default { getCodeforcesActivity, normalizeCodeforcesHandle };
