# LinkedIn Auto-Poster Agent Workflow

This module contains the LangChain JS + Gemini agentic workflow for LinkedIn post generation and publishing.

## Agents

- Activity Analysis Agent: summarizes GitHub activity, coding stats, and project updates.
- Content Generation Agent: uses LangChain JS + Gemini to plan strategy, generate multiple candidates, judge the strongest candidate, rewrite it, and repair weak output.
- Content Optimization Agent: uses LangChain JS + Gemini for developmental editing, strict quality criticism, revision loops, and final voice polish.
- Hashtag Generation Agent: uses LangChain JS + Gemini to create relevant LinkedIn hashtags.
- Publishing Agent: uses a LangChain custom tool to publish automatically or wait for approval.

Agent outputs are intentionally structured:

- Analysis returns achievements, highlights, primary theme, confidence score, and metrics.
- Generation uses verified achievements, an internal strategy planner, candidate writing, candidate judging, and optional style memory.
- Optimization removes repetition, keeps factual claims intact, and runs internal quality critic/revision passes.
- Hashtags are validated, deduplicated, and kept to exactly 5.
- Publishing validates content and LinkedIn credentials before auto-publishing.

There is no hardcoded fallback post. If Gemini is unavailable, invalid, or there is no verified activity, the workflow returns an error instead of fabricating a post.

## LangChain Tools

The workflow also includes custom LangChain tools:

- `github_activity_tool`: fetches and normalizes GitHub events.
- `style_memory_retrieval_tool`: retrieves old LinkedIn post examples using style memory and embeddings.
- `post_quality_check_tool`: checks word count, paragraph structure, exactly 5 hashtags, weak phrasing, concept depth, overclaiming risk, and readiness.
- `linkedin_publishing_tool`: publishes the final post or returns an approval-waiting result.

This keeps the project stable like a deterministic multi-agent pipeline while still showing real LangChain tool usage.

## Graph-Style Orchestration

`workflow.js` exposes a graph-style runtime trace for every generation run:

- `nodes`: Activity Analysis, Style Memory, Content Generation, Content Optimization, Hashtag Generation, Quality Gate, Quality Repair, Publishing
- `edges`: the directed flow between those nodes
- `trace`: runtime status and duration for each executed node

This is not Python LangGraph `StateGraph`; it is a JavaScript graph-style orchestration layer built around LangChain JS + Gemini. It gives the same interview-friendly idea: specialized agents pass structured output through a controlled graph of steps.

## File Structure

```txt
activityAnalysisAgent.js
contentGenerationAgent.js
contentOptimizationAgent.js
hashtagGenerationAgent.js
publishingAgent.js
tools.js
agentUtils.js
agents.js
workflow.js
integrations.js
```

`agents.js` is the public export file. Each agent lives in its own module so the workflow is easier to explain, test, and extend.

## Environment Variables

```env
GEMINI_API_KEY=your_google_gemini_key
GEMINI_MODEL=gemini-2.5-flash
USE_LANGCHAIN=false
REQUIRE_LANGCHAIN=false
GITHUB_TOKEN=optional_github_token
```

The main app stores the LinkedIn access token after OAuth login. `LINKEDIN_ACCESS_TOKEN` and `LINKEDIN_AUTHOR_URN` are only needed if you call the standalone `/api/linkedin-auto-poster/publish` route manually.

LangChain packages are already included in `server/package.json`. Keep `USE_LANGCHAIN=true` for the full LangChain path. If `USE_LANGCHAIN=false`, direct Gemini REST calls are used, but still no local fallback post is generated.

## Mount Route

Add this to your Express app entry file:

```js
import linkedinAutoPosterRoutes from "./routes/linkedinAutoPosterRoutes.js";

app.use("/api/linkedin-auto-poster", linkedinAutoPosterRoutes);
```

## Generate Post For Approval

```http
POST /api/linkedin-auto-poster/generate
Content-Type: application/json
```

```json
{
  "githubUsername": "your-github-username",
  "codingStats": {
    "leetcodeSolved": 25,
    "learned": ["LangChain", "MERN", "Agentic AI"]
  },
  "projectUpdates": [
    "Built a MERN LinkedIn auto-poster",
    "Integrated Gemini for content generation"
  ],
  "publishMode": "approval"
}
```

## Generate And Publish Automatically

```json
{
  "githubUsername": "your-github-username",
  "publishMode": "auto"
}
```

## Publish Approved Post

```http
POST /api/linkedin-auto-poster/publish
Content-Type: application/json
```

```json
{
  "post": "Final approved LinkedIn post text..."
}
```

## Style Memory / Old LinkedIn Posts

Import previous LinkedIn posts so generation can match the user's tone and structure.

```http
POST /api/style-memory/import
Content-Type: application/json
```

```json
{
  "posts": [
    "Old LinkedIn post text...",
    "Another previous post..."
  ]
}
```

List saved style references:

```http
GET /api/style-memory
```

When `GEMINI_API_KEY` is configured, imported posts are embedded with Gemini embeddings and relevant examples are retrieved during post generation. Without Gemini, post generation fails clearly because the project intentionally avoids hardcoded fallback content.
