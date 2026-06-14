import { DynamicTool } from "@langchain/core/tools";
import styleMemoryService from "../../services/styleMemoryService.js";
import { getGitHubActivity, publishToLinkedIn } from "./integrations.js";

function parseToolInput(input) {
  if (!input) {
    return {};
  }

  if (typeof input === "object") {
    return input;
  }

  try {
    return JSON.parse(input);
  } catch {
    return { value: input };
  }
}

function stringifyToolOutput(output) {
  return JSON.stringify(output, null, 2);
}

export async function invokeJsonTool(tool, payload = {}) {
  const result = await tool.invoke(JSON.stringify(payload));
  return parseToolInput(result);
}

export function createGitHubActivityTool(defaults = {}) {
  return new DynamicTool({
    name: "github_activity_tool",
    description:
      "Fetches recent GitHub activity for a developer and returns normalized events for the Activity Analysis Agent.",
    func: async (input) => {
      const args = parseToolInput(input);
      const username = args.username || defaults.username;
      const token = args.token || defaults.token;
      const sinceDate = args.sinceDate || defaults.sinceDate;

      if (!username) {
        return stringifyToolOutput({
          status: "skipped",
          reason: "github username not provided",
          githubActivity: [],
        });
      }

      const githubActivity = await getGitHubActivity(username, token, sinceDate);

      return stringifyToolOutput({
        status: "completed",
        username,
        eventCount: githubActivity.length,
        githubActivity,
      });
    },
  });
}

export function createStyleMemoryRetrievalTool(defaults = {}) {
  return new DynamicTool({
    name: "style_memory_retrieval_tool",
    description:
      "Retrieves relevant old LinkedIn posts using style memory and embeddings so generation can match the user's tone.",
    func: async (input) => {
      const args = parseToolInput(input);
      const userId = args.userId || defaults.userId;
      const query = args.query || defaults.query || "";
      const limit = Number(args.limit || defaults.limit || 3);

      if (!userId) {
        return stringifyToolOutput({
          status: "skipped",
          reason: "user id not provided",
          styleContext: "",
          memoryCount: 0,
        });
      }

      const memories = await styleMemoryService.findRelevantMemories(userId, query, limit);

      return stringifyToolOutput({
        status: "completed",
        memoryCount: memories.length,
        styleContext: styleMemoryService.buildStyleContext(memories),
        memoryIds: memories.map((memory) => String(memory._id)),
      });
    },
  });
}

export function createPostQualityCheckTool() {
  return new DynamicTool({
    name: "post_quality_check_tool",
    description:
      "Checks a generated LinkedIn post for length, hashtag count, factual-risk signals, and publishing readiness.",
    func: async (input) => {
      const args = parseToolInput(input);
      const content = String(args.content || "").trim();
      const hashtags = content.match(/#[A-Za-z0-9_]+/g) || [];
      const wordCount = content.split(/\s+/).filter(Boolean).length;
      const bodyWithoutHashtags = content.replace(/#[A-Za-z0-9_]+/g, "").trim();
      const paragraphCount = bodyWithoutHashtags.split(/\n\s*\n/).filter(Boolean).length;
      const issues = [];

      if (!content) {
        issues.push("Post is empty.");
      }

      if (wordCount > 260) {
        issues.push("Post is longer than the recommended LinkedIn update length.");
      }

      if (wordCount < 130) {
        issues.push("Post is too short to feel like a strong storytelling update.");
      }

      if (paragraphCount < 3) {
        issues.push("Post needs a clearer multi-paragraph story arc.");
      }

      if (hashtags.length !== 5) {
        issues.push("Post must include exactly 5 hashtags.");
      }

      if (/guaranteed|best ever|world.?class|100%|hired by/i.test(content)) {
        issues.push("Post may contain overclaiming language.");
      }

      if (/productive week|consistency is key|learned a lot|completed \d+|each problem (was|presented)|grind never stops/i.test(content)) {
        issues.push("Post contains generic or weak progress-caption phrasing.");
      }

      if (!/(debug|pattern|clarity|understand|implementation|concept|sql|array|hash|pointer|dynamic|graph|tree|practice|discipline)/i.test(bodyWithoutHashtags)) {
        issues.push("Post needs stronger concept depth or human learning reflection.");
      }

      const score = Math.max(1, 10 - issues.length * 1.5);

      return stringifyToolOutput({
        status: issues.length ? "needs_review" : "ready",
        score,
        wordCount,
        hashtagCount: hashtags.length,
        issues,
      });
    },
  });
}

export function createLinkedInPublishingTool(defaults = {}) {
  return new DynamicTool({
    name: "linkedin_publishing_tool",
    description:
      "Publishes an approved LinkedIn post or returns an approval-waiting result depending on publish mode.",
    func: async (input) => {
      const args = parseToolInput(input);
      const content = String(args.content || defaults.content || "").trim();
      const mode = args.publishMode || defaults.publishMode || "approval";
      const accessToken = args.linkedinAccessToken || defaults.linkedinAccessToken;
      const authorUrn = args.linkedinAuthorUrn || defaults.linkedinAuthorUrn;

      if (!content) {
        throw new Error("Cannot publish an empty post");
      }

      if (mode !== "auto") {
        return stringifyToolOutput({
          status: "awaiting_approval",
          mode,
          requiresApproval: true,
          message: "Post generated and waiting for user approval.",
        });
      }

      if (!accessToken || !authorUrn) {
        throw new Error("LinkedIn credentials are required for auto publishing");
      }

      const response = await publishToLinkedIn(accessToken, authorUrn, content);

      return stringifyToolOutput({
        status: "published",
        mode,
        publishedAt: new Date().toISOString(),
        response,
      });
    },
  });
}
