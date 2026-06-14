import jwt from 'jsonwebtoken';
import axios from 'axios';
import User from '../models/User.js';
import env from '../config/env.js';
import githubService from '../services/githubService.js';
import leetcodeService from '../services/leetcodeService.js';
import codeforcesService from '../services/codeforcesService.js';
import codechefService from '../services/codechefService.js';

const getClientUrl = () => env.clientUrl;

const generateToken = (user) => {
  return jwt.sign({ id: user._id, linkedinId: user.linkedinId }, env.jwtSecret, {
    expiresIn: '30d',
  });
};

export const linkedinAuth = (req, res) => {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.linkedin.clientId,
    redirect_uri: env.linkedin.callbackUrl,
    scope: 'openid profile email w_member_social',
    state: Math.random().toString(36).slice(2),
  });

  res.redirect(`https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`);
};

const decodeJwtPayload = (token) => {
  try {
    const payload = token.split('.')[1];
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    return JSON.parse(decoded);
  } catch {
    return {};
  }
};

export const linkedinCallback = async (req, res) => {
  const clientUrl = getClientUrl();

  try {
    const { code } = req.query;

    if (!code) {
      return res.redirect(`${clientUrl}/login?error=${encodeURIComponent('LinkedIn authorization code missing')}`);
    }

    const tokenBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: env.linkedin.callbackUrl,
      client_id: env.linkedin.clientId,
      client_secret: env.linkedin.clientSecret,
    });

    const tokenResponse = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', tokenBody.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 15000,
    });

    const tokenData = tokenResponse.data;

    const userInfoResponse = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
      timeout: 15000,
    });

    const userInfo = userInfoResponse.data;

    const idTokenClaims = tokenData.id_token ? decodeJwtPayload(tokenData.id_token) : {};
    const linkedinId = userInfo.sub || idTokenClaims.sub;
    const name = userInfo.name || idTokenClaims.name || '';
    const email = userInfo.email || idTokenClaims.email || '';

    if (!linkedinId) {
      return res.redirect(`${clientUrl}/login?error=${encodeURIComponent('LinkedIn profile did not include a user id')}`);
    }

    const user = await User.findOneAndUpdate(
      { linkedinId },
      {
        linkedinId,
        name,
        email,
        accessToken: tokenData.access_token,
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    const appToken = generateToken(user);
    return res.redirect(`${clientUrl}/dashboard?token=${appToken}`);
  } catch (error) {
    const linkedinMessage =
      error.response?.data?.error_description ||
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'LinkedIn login failed';

    return res.redirect(`${clientUrl}/login?error=${encodeURIComponent(linkedinMessage)}`);
  }
};

export const getMe = async (req, res) => {
  try {
    const user = req.user || null;
    if (!user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const safeUser = {
      _id: user._id,
      linkedinId: user.linkedinId,
      name: user.name,
      email: user.email,
      postingMode: user.postingMode,
      postingIntervalDays: user.postingIntervalDays,
      postingTime: user.postingTime,
      postingTimezone: user.postingTimezone,
      lastScheduledPostAt: user.lastScheduledPostAt,
      githubUsername: user.githubUsername,
      leetcodeUsername: user.leetcodeUsername,
      codeforcesHandle: user.codeforcesHandle,
      codechefUsername: user.codechefUsername,
      hackerrankUsername: user.hackerrankUsername,
      gfgUsername: user.gfgUsername,
      atcoderUsername: user.atcoderUsername,
      kaggleUsername: user.kaggleUsername,
    };

    res.json(safeUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const logout = (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ message: 'Logout failed' });
    }
    res.json({ message: 'Logged out' });
  });
};

export const updateSettings = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const {
      githubUsername,
      leetcodeUsername,
      codeforcesHandle,
      codechefUsername,
      hackerrankUsername,
      gfgUsername,
      atcoderUsername,
      kaggleUsername,
      postingMode,
      postingIntervalDays,
      postingTime,
      postingTimezone,
    } = req.body;

    user.githubUsername =
      githubUsername !== undefined
        ? githubService.normalizeGithubUsername(githubUsername)
        : user.githubUsername;
    user.leetcodeUsername =
      leetcodeUsername !== undefined
        ? leetcodeService.normalizeLeetcodeUsername(leetcodeUsername)
        : user.leetcodeUsername;
    user.codeforcesHandle =
      codeforcesHandle !== undefined
        ? codeforcesService.normalizeCodeforcesHandle(codeforcesHandle)
        : user.codeforcesHandle;
    user.codechefUsername =
      codechefUsername !== undefined
        ? codechefService.normalizeCodechefUsername(codechefUsername)
        : user.codechefUsername;
    user.hackerrankUsername = hackerrankUsername ?? user.hackerrankUsername;
    user.gfgUsername = gfgUsername ?? user.gfgUsername;
    user.atcoderUsername = atcoderUsername ?? user.atcoderUsername;
    user.kaggleUsername = kaggleUsername ?? user.kaggleUsername;
    user.postingMode = postingMode ?? user.postingMode;

    if (postingIntervalDays !== undefined) {
      const interval = Number(postingIntervalDays);
      if (!Number.isInteger(interval) || interval < 1 || interval > 30) {
        return res.status(400).json({ message: 'Posting interval must be between 1 and 30 days' });
      }
      user.postingIntervalDays = interval;
    }

    if (postingTime !== undefined) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(postingTime)) {
        return res.status(400).json({ message: 'Posting time must use HH:mm format' });
      }
      user.postingTime = postingTime;
    }

    user.postingTimezone = postingTimezone ?? user.postingTimezone;

    await user.save();

    res.json({
      message: 'Settings updated',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        postingMode: user.postingMode,
        postingIntervalDays: user.postingIntervalDays,
        postingTime: user.postingTime,
        postingTimezone: user.postingTimezone,
        githubUsername: user.githubUsername,
        leetcodeUsername: user.leetcodeUsername,
        codeforcesHandle: user.codeforcesHandle,
        codechefUsername: user.codechefUsername,
        hackerrankUsername: user.hackerrankUsername,
        gfgUsername: user.gfgUsername,
        atcoderUsername: user.atcoderUsername,
        kaggleUsername: user.kaggleUsername,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
