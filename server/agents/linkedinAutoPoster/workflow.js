import {
  activityAnalysisAgent,
  contentGenerationAgent,
  contentOptimizationAgent,
  hashtagGenerationAgent,
  publishingAgent,
} from "./agents.js";
import {
  createGitHubActivityTool,
  createPostQualityCheckTool,
  createStyleMemoryRetrievalTool,
  invokeJsonTool,
} from "./tools.js";

function normalizePublishMode(value) {
  return value === "auto" ? "auto" : "approval";
}

function buildFinalPost(body, hashtags = []) {
  return [body, hashtags.join(" ")].filter(Boolean).join("\n\n");
}

const AGENT_GRAPH_NODES = [
  { id: "activity_analysis", label: "Activity Analysis Agent" },
  { id: "style_memory", label: "Style Memory Retrieval Tool" },
  { id: "content_generation", label: "Content Generation Agent" },
  { id: "content_optimization", label: "Content Optimization Agent" },
  { id: "hashtag_generation", label: "Hashtag Generation Agent" },
  { id: "quality_gate", label: "Post Quality Check Tool" },
  { id: "quality_repair", label: "Quality Repair Pass" },
  { id: "publishing", label: "Publishing Agent" },
];

const AGENT_GRAPH_EDGES = [
  ["activity_analysis", "style_memory"],
  ["style_memory", "content_generation"],
  ["content_generation", "content_optimization"],
  ["content_optimization", "hashtag_generation"],
  ["hashtag_generation", "quality_gate"],
  ["quality_gate", "quality_repair"],
  ["quality_gate", "publishing"],
  ["quality_repair", "publishing"],
];

async function runGraphNode(trace, id, runner) {
  const startedAt = Date.now();
  const node = AGENT_GRAPH_NODES.find((item) => item.id === id) || { id, label: id };

  try {
    const output = await runner();
    trace.push({
      id,
      label: node.label,
      status: "completed",
      durationMs: Date.now() - startedAt,
    });
    return output;
  } catch (error) {
    trace.push({
      id,
      label: node.label,
      status: "failed",
      durationMs: Date.now() - startedAt,
      error: error.message,
    });
    throw error;
  }
}

async function collectActivity(input) {
  if (input.activityData) {
    return {
      ...input.activityData,
      codingStats: input.codingStats || input.activityData.codingStats || {},
      projectUpdates: input.projectUpdates || input.activityData.projectUpdates || [],
    };
  }

  const githubUsername = input.githubUsername || input.github?.username;
  const githubToken = input.githubToken || input.github?.token || process.env.GITHUB_TOKEN;
  const toolTrace = [];
  let githubActivity = input.githubActivity || [];

  if (!githubActivity.length) {
    const githubTool = createGitHubActivityTool({
      username: githubUsername,
      token: githubToken,
      sinceDate: input.sinceDate,
    });
    const result = await invokeJsonTool(githubTool, {});
    githubActivity = result.githubActivity || [];
    toolTrace.push({
      tool: githubTool.name,
      status: result.status,
      eventCount: result.eventCount || 0,
      reason: result.reason,
    });
  }

  return {
    githubActivity,
    codingStats: input.codingStats || {},
    projectUpdates: input.projectUpdates || [],
    toolTrace,
  };
}

export async function runLinkedInAutoPosterWorkflow(input = {}) {
  const activity = await collectActivity(input);
  const toolTrace = [...(activity.toolTrace || [])];
  const agentTrace = [];
  delete activity.toolTrace;

  const analysis = await runGraphNode(agentTrace, "activity_analysis", () => activityAnalysisAgent(activity));
  const styleMemoryTool = createStyleMemoryRetrievalTool({
    userId: input.userId,
    query: JSON.stringify({
      primaryTheme: analysis.primaryTheme,
      achievements: analysis.achievements,
      activity,
    }),
    limit: 3,
  });
  const styleMemoryResult = await runGraphNode(agentTrace, "style_memory", () =>
    input.styleContext
      ? { status: "provided", styleContext: input.styleContext, memoryCount: 0 }
      : invokeJsonTool(styleMemoryTool, {})
  );
  const styleContext = input.styleContext || styleMemoryResult.styleContext || "";

  toolTrace.push({
    tool: styleMemoryTool.name,
    status: styleMemoryResult.status,
    memoryCount: styleMemoryResult.memoryCount || 0,
    reason: styleMemoryResult.reason,
  });

  const rawPost = await runGraphNode(agentTrace, "content_generation", () =>
    contentGenerationAgent(analysis, {
      ...(input.generationOptions || {}),
      styleContext,
    })
  );
  let optimizedPost = await runGraphNode(agentTrace, "content_optimization", () =>
    contentOptimizationAgent(rawPost, {
      ...(input.optimizationOptions || {}),
      analysis,
    })
  );
  let hashtags = await runGraphNode(agentTrace, "hashtag_generation", () =>
    hashtagGenerationAgent(analysis, optimizedPost, input.hashtagOptions)
  );
  let finalPost = buildFinalPost(optimizedPost, hashtags);
  const qualityTool = createPostQualityCheckTool();
  let quality = await runGraphNode(agentTrace, "quality_gate", () => invokeJsonTool(qualityTool, { content: finalPost }));
  toolTrace.push({
    tool: qualityTool.name,
    status: quality.status,
    score: quality.score,
    issueCount: quality.issues?.length || 0,
  });

  if (quality.status !== "ready" || Number(quality.score || 0) < 8) {
    optimizedPost = await runGraphNode(agentTrace, "quality_repair", () =>
      contentOptimizationAgent(optimizedPost, {
        ...(input.optimizationOptions || {}),
        analysis,
        revisionBrief: [
          "Final workflow quality gate failed. Rewrite the post body to fix these issues before publishing.",
          ...(quality.issues || []),
        ].join("\n"),
        temperature: 0.58,
        polishTemperature: 0.35,
      })
    );
    hashtags = await runGraphNode(agentTrace, "hashtag_generation", () =>
      hashtagGenerationAgent(analysis, optimizedPost, input.hashtagOptions)
    );
    finalPost = buildFinalPost(optimizedPost, hashtags);
    quality = await runGraphNode(agentTrace, "quality_gate", () => invokeJsonTool(qualityTool, { content: finalPost }));
    toolTrace.push({
      tool: `${qualityTool.name}_repair_pass`,
      status: quality.status,
      score: quality.score,
      issueCount: quality.issues?.length || 0,
    });
  }

  const publishing = await runGraphNode(agentTrace, "publishing", () =>
    publishingAgent(finalPost, {
      publishMode: normalizePublishMode(input.publishMode || input.userPreference),
      linkedinAccessToken: input.linkedinAccessToken,
      linkedinAuthorUrn: input.linkedinAuthorUrn,
    })
  );

  return {
    agentGraph: {
      framework: "LangChain JS + Gemini graph-style orchestration",
      nodes: AGENT_GRAPH_NODES,
      edges: AGENT_GRAPH_EDGES,
      trace: agentTrace,
    },
    activity,
    analysis,
    rawPost,
    optimizedPost,
    hashtags,
    finalPost,
    quality,
    publishing,
    toolTrace,
  };
}

export async function publishApprovedLinkedInPost(input = {}) {
  if (!input.post) {
    throw new Error("post is required");
  }

  return publishingAgent(input.post, {
    publishMode: "auto",
    linkedinAccessToken: input.linkedinAccessToken,
    linkedinAuthorUrn: input.linkedinAuthorUrn,
  });
}
