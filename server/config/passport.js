import passport from 'passport';
import OpenIDConnectStrategy from 'passport-openidconnect';
import User from '../models/User.js';
import env from './env.js';

const hasLinkedInConfig =
  env.linkedin.clientId &&
  env.linkedin.clientSecret &&
  env.linkedin.callbackUrl;

if (hasLinkedInConfig) {
  passport.use(
    new OpenIDConnectStrategy(
      {
        issuer: 'https://www.linkedin.com',
        authorizationURL: 'https://www.linkedin.com/oauth/v2/authorization',
        tokenURL: 'https://www.linkedin.com/oauth/v2/accessToken',
        userInfoURL: 'https://api.linkedin.com/v2/userinfo',
        clientID: env.linkedin.clientId,
        clientSecret: env.linkedin.clientSecret,
        callbackURL: env.linkedin.callbackUrl,
        scope: ['openid', 'profile', 'email', 'w_member_social'],
      },
      async (issuer, profile, context, idToken, accessToken, refreshToken, done) => {
        try {
          const email = profile.emails?.[0]?.value || profile._json?.email || '';
          const linkedinId = profile.id || profile._json?.sub || '';
          const name = profile.displayName || profile._json?.name || '';

          const existingUser = await User.findOne({ linkedinId });

          if (existingUser) {
            existingUser.accessToken = accessToken;
            existingUser.name = name || existingUser.name;
            existingUser.email = email || existingUser.email;
            await existingUser.save();
            return done(null, existingUser);
          }

          const user = await User.create({
            linkedinId,
            name,
            email,
            accessToken,
          });

          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
} else {
  console.warn('LinkedIn auth is disabled. Set LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, and LINKEDIN_CALLBACK_URL to enable login.');
}

passport.serializeUser((user, done) => {
  done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});
