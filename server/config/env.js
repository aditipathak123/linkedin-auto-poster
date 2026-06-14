import dotenv from 'dotenv';

dotenv.config();

const required = (name) => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} environment variable is required`);
  }

  return value;
};

const optional = (name, fallback = '') => {
  return process.env[name]?.trim() || fallback;
};

const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: Number(optional('PORT', '5000')),
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  clientUrl: required('CLIENT_URL'),
  linkedin: {
    clientId: required('LINKEDIN_CLIENT_ID'),
    clientSecret: required('LINKEDIN_CLIENT_SECRET'),
    callbackUrl: required('LINKEDIN_CALLBACK_URL'),
  },
  gemini: {
    apiKey: optional('GEMINI_API_KEY'),
    model: optional('GEMINI_MODEL', 'gemini-2.5-flash'),
    useLangChain: optional('USE_LANGCHAIN', 'false') === 'true',
    requireLangChain: optional('REQUIRE_LANGCHAIN', 'false') === 'true',
  },
  weeklyJob: {
    enabled: optional('WEEKLY_JOB_ENABLED', 'true') === 'true',
    cron: optional('WEEKLY_JOB_CRON', '*/5 * * * *'),
    timezone: optional('WEEKLY_JOB_TIMEZONE', 'Asia/Kolkata'),
    label: optional('WEEKLY_JOB_LABEL', 'Every Sunday 9 PM IST'),
  },
  cloudinary: {
    cloudName: optional('CLOUDINARY_CLOUD_NAME'),
    apiKey: optional('CLOUDINARY_API_KEY'),
    apiSecret: optional('CLOUDINARY_API_SECRET'),
    folder: optional('CLOUDINARY_FOLDER', 'linkedin-auto-poster'),
  },
};

export default env;
