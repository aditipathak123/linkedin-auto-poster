# LinkedIn Auto-Poster

LinkedIn Auto-Poster is a MERN + Agentic AI application that tracks coding activity, analyzes weekly progress, generates professional LinkedIn posts with Google Gemini, and publishes them automatically or after user approval.

## Features

- LinkedIn OAuth login
- GitHub, LeetCode, Codeforces, and CodeChef activity tracking
- URL or username based platform settings
- Remove/disconnect any platform from settings
- LangChain JS + Gemini multi-agent post generation
- Activity analysis, generation, optimization, hashtag, and publishing agents
- Exactly 5 hashtag generation
- Manual edit, regenerate, approve, skip, archive, restore, and delete post flows
- Flexible posting interval and time
- Style memory from old LinkedIn posts
- Optional Cloudinary upload for certificates/screenshots
- Support chat powered by Gemini

## Tech Stack

Frontend:
- React
- Vite
- Tailwind CSS
- Axios
- Lucide React

Backend:
- Node.js
- Express
- MongoDB Atlas + Mongoose
- LinkedIn OAuth
- JWT auth
- Google Gemini
- LangChain JS
- node-cron
- Puppeteer for CodeChef scraping
- Cloudinary for optional media uploads

## Agent Architecture

The project uses five main agents:

1. Activity Analysis Agent
   Extracts metrics, verified achievements, platform signals, concepts, and learning arcs.

2. Content Generation Agent
   Uses Gemini through LangChain to plan strategy, create multiple post candidates, select the best one, rewrite it, and repair weak output.

3. Content Optimization Agent
   Runs developmental editing, strict quality criticism, weak phrase checks, revision loops, and final voice polish.

4. Hashtag Generation Agent
   Generates exactly 5 relevant hashtags from verified activity and final content.

5. Publishing Agent
   Applies approval/auto-publish policy and validates LinkedIn publishing credentials.

No hardcoded fallback LinkedIn post is used. If Gemini is missing or returns invalid content, the backend returns a clear error.

The workflow is also exposed as a graph-style orchestration object. Every generation run returns:

- `agentGraph.nodes`: all workflow nodes
- `agentGraph.edges`: node-to-node flow
- `agentGraph.trace`: completed/failed node status with execution time

This gives the project a LangGraph-like explanation while staying inside the existing JavaScript + LangChain + Gemini stack.

## Local Setup

Install backend dependencies:

```powershell
cd C:\linkedin-auto-poster-complete-era\server
npm install
```

Install frontend dependencies:

```powershell
cd C:\linkedin-auto-poster-complete-era\client
npm install
```

Create backend env file:

```powershell
copy server\.env.example server\.env
```

Create frontend env file:

```powershell
copy client\.env.example client\.env
```

## Backend Environment

Required in `server/.env`:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173

LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
LINKEDIN_CALLBACK_URL=http://localhost:5000/auth/linkedin/callback

GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
USE_LANGCHAIN=true
```

Optional:

```env
GITHUB_TOKEN=optional_github_token_for_higher_rate_limit

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Cloudinary can be added at the end. The rest of the project works without Cloudinary; only media upload will show a configuration error until keys are added.

## Frontend Environment

Required in `client/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_WEEKLY_JOB_LABEL=Custom interval and time
```

## LinkedIn App Setup

In LinkedIn Developer Portal:

- Add product: `Sign in with LinkedIn using OpenID Connect`
- Add product: `Share on LinkedIn`
- Add redirect URL:

```txt
http://localhost:5000/auth/linkedin/callback
```

For deployment, also add:

```txt
https://your-backend-domain.com/auth/linkedin/callback
```

Use the LinkedIn client ID and client secret in `server/.env`.

## Run Locally

Backend:

```powershell
cd C:\linkedin-auto-poster-complete-era\server
npm run dev
```

Frontend:

```powershell
cd C:\linkedin-auto-poster-complete-era\client
npm run dev
```

Open:

```txt
http://localhost:5173
```

## Common Issues

Port 5000 already in use:

```powershell
netstat -ano | findstr :5000
taskkill /PID YOUR_PID /F
```

MongoDB authentication failed:
- Check Atlas database username and password.
- If password has special characters, URL encode it.
- Make sure your IP is allowed in Atlas Network Access.

GitHub 403:
- Public API rate limit may be reached.
- Add `GITHUB_TOKEN` in `server/.env` and restart backend.

Gemini error:
- Check `GEMINI_API_KEY`.
- Keep `GEMINI_MODEL=gemini-2.5-flash`.

Cloudinary error:
- Add Cloudinary keys only when you want upload support.

## Build

Client production build:

```powershell
cd C:\linkedin-auto-poster-complete-era\client
npm run build
```

Server syntax can be checked with:

```powershell
cd C:\linkedin-auto-poster-complete-era
node --check server/index.js
```
