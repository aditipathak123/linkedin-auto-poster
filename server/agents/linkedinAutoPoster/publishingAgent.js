import { buildAgentCard } from "./agentUtils.js";
import { createLinkedInPublishingTool, invokeJsonTool } from "./tools.js";

const AGENT_CARD = buildAgentCard(
  "Publishing Agent",
  "Applies approval policy and publishes only when LinkedIn credentials are valid.",
  ["Approval gate", "LinkedIn credential validator", "LinkedIn UGC publisher"]
);

function buildPublishingAudit(mode, content) {
  const genericPhrases = [
    "productive week",
    "consistency is key",
    "each problem",
    "completed ",
    "learned a lot",
    "grind never stops",
  ];
  const lowerContent = content.toLowerCase();
  const genericWarnings = genericPhrases.filter((phrase) => lowerContent.includes(phrase));

  return {
    mode,
    contentLength: content.length,
    checkedAt: new Date().toISOString(),
    guardrails: [
      "non-empty content",
      "approval mode respected",
      "credential validation before auto publish",
      "generic phrase audit",
    ],
    genericWarnings,
  };
}

export async function publishingAgent(post, options = {}) {
  const mode = options.publishMode || "approval";
  const content = String(post || "").trim();

  if (!content) {
    throw new Error("Cannot publish an empty post");
  }

  const publishingTool = createLinkedInPublishingTool({
    publishMode: mode,
    linkedinAccessToken: options.linkedinAccessToken,
    linkedinAuthorUrn: options.linkedinAuthorUrn,
  });

  if (mode === "auto") {
    if (!options.linkedinAccessToken || !options.linkedinAuthorUrn) {
      throw new Error("LinkedIn credentials are required for auto publishing");
    }
  }

  const result = await invokeJsonTool(publishingTool, { content });

  return {
    agent: AGENT_CARD,
    ...result,
    audit: buildPublishingAudit(mode, content),
  };
}
