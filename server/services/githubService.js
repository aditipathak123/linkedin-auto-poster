import axios from 'axios';

export const normalizeGithubUsername = (value = '') => {
  const input = String(value).trim();
  if (!input) return '';

  const match = input.match(/github\.com\/([^/?#\s]+)/i);
  if (match?.[1]) {
    return decodeURIComponent(match[1]).replace(/^@/, '').replace(/\/$/, '');
  }

  return input.replace(/^@/, '').replace(/\/$/, '').trim();
};

function buildGithubError(error) {
  const status = error.response?.status;
  const message = error.response?.data?.message || error.message;

  if (status === 403) {
    const rateLimitRemaining = error.response?.headers?.['x-ratelimit-remaining'];

    if (rateLimitRemaining === '0') {
      return new Error('GitHub API rate limit reached. Add a valid GITHUB_TOKEN in server/.env and try again after restart.');
    }

    return new Error(
      `GitHub blocked this request (${message}). Check username, public activity, and add a valid GITHUB_TOKEN in server/.env.`
    );
  }

  if (status === 404) {
    return new Error('GitHub profile was not found. Check the username or profile URL.');
  }

  return new Error(message);
}

const getGithubActivity = async (username, token = process.env.GITHUB_TOKEN) => {
  const normalizedUsername = normalizeGithubUsername(username);
  if (!normalizedUsername) return { commits: 0, prs: 0, username: '' };

  let response;

  try {
    response = await axios.get(`https://api.github.com/users/${encodeURIComponent(normalizedUsername)}/events`, {
      headers: {
        Accept: 'application/vnd.github.v3+json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      timeout: 12000,
    });
  } catch (error) {
    throw buildGithubError(error);
  }

  const events = response.data || [];
  const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let commits = 0;
  let prs = 0;

  events.forEach((event) => {
    const createdAt = new Date(event.created_at).getTime();
    if (createdAt < since) return;

    if (event.type === 'PushEvent') {
      commits += event.payload.commits?.length || 0;
    }

    if (event.type === 'PullRequestEvent') {
      prs += 1;
    }
  });

  return { commits, prs, username: normalizedUsername };
};

export default { getGithubActivity, normalizeGithubUsername };
