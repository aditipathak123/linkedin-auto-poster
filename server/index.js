import express from 'express';
import cors from 'cors';
import session from 'express-session';
import passport from 'passport';
import env from './config/env.js';
import connectDB from './config/db.js';
import './config/passport.js';
import authRoutes from './routes/authRoutes.js';
import postRoutes from './routes/postRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import linkedinAutoPosterRoutes from './routes/linkedinAutoPosterRoutes.js';
import styleMemoryRoutes from './routes/styleMemoryRoutes.js';
import weeklyJob from './jobs/weeklyJob.js';

const app = express();
const PORT = env.port;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

app.use(
  session({
    secret: env.jwtSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
      secure: env.nodeEnv === 'production',
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use('/auth', authRoutes);
app.use('/api/post', postRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/linkedin-auto-poster', linkedinAutoPosterRoutes);
app.use('/api/style-memory', styleMemoryRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/', (req, res) => {
  res.json({ message: 'LinkedIn Auto-Poster API is running' });
});

const startServer = async () => {
  try {
    await connectDB();
    if (env.weeklyJob.enabled) {
      weeklyJob();
    }
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Server failed to start:', error);
    process.exit(1);
  }
};

startServer();
