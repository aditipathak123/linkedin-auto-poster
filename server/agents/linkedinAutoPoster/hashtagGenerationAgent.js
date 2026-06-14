import { generateWithGemini, runLangChainTextAgent } from "./integrations.js";
import { buildAgentCard, unique } from "./agentUtils.js";

const AGENT_CARD = buildAgentCard(
  "Hashtag Generation Agent",
  "Selects relevant LinkedIn hashtags based only on supported activity.",
  ["LangChain ChatPromptTemplate", "Gemini", "Hashtag validator"]
);

function normalizeHashtags(values = []) {
  return unique(
    values
      .map((tag) => tag.replace(/[^#A-Za-z0-9_]/g, ""))
      .filter((tag) => /^#[A-Za-z][A-Za-z0-9_]{1,40}$/.test(tag))
  ).slice(0, 5);
}

export async function hashtagGenerationAgent(analysis, post, options = {}) {
  const achievements = Array.isArray(analysis.achievements) ? analysis.achievements : [];
  const systemPrompt = [
    "You are a hashtag strategy agent for developer LinkedIn posts.",
    "Choose exactly 5 hashtags that improve discoverability without sounding spammy.",
    "",
    "Rules:",
    "- Prefer professional and common developer hashtags that match the post.",
    "- Include technology/platform tags only when supported by achievements.",
    "- Avoid unsupported buzzwords.",
    "- Avoid overly broad spam tags.",
    "- At least 2 hashtags should reflect learning identity or developer growth.",
    "- At least 1 hashtag should reflect the strongest verified platform or concept.",
    "- Use readable PascalCase when possible.",
    "- Do not include more than one AI hashtag unless AI work is verified.",
    "- Good examples when supported: #LearningInPublic #SoftwareEngineering #DataStructures #LeetCode #CompetitiveProgramming #GitHub #SQL #MERN.",
    "- Return exactly 5 hashtags separated by spaces.",
  ].join("\n");
  const humanPrompt = "Achievements:\n{achievements}\n\nPost:\n{post}";
  const variables = {
    achievements: achievements.join("\n") || "No specific achievements provided.",
    post: post || "No post provided.",
  };

  try {
    const result = await runLangChainTextAgent({
      agentName: AGENT_CARD.name,
      systemPrompt,
      humanPrompt,
      variables,
      temperature: options.temperature ?? 0.4,
      maxOutputTokens: 120,
    });

    const generatedHashtags = normalizeHashtags(result.match(/#[A-Za-z0-9_]+/g) || []);
    if (generatedHashtags.length !== 5) {
      throw new Error("Gemini did not return exactly 5 valid hashtags");
    }
    return generatedHashtags;
  } catch (error) {
    const result = await generateWithGemini(
      `${systemPrompt}\n\nAchievements:\n${variables.achievements}\n\nPost:\n${variables.post}`,
      {
        temperature: options.temperature ?? 0.4,
        maxOutputTokens: 120,
      }
    );
    const generatedHashtags = normalizeHashtags(result.match(/#[A-Za-z0-9_]+/g) || []);
    if (generatedHashtags.length !== 5) {
      throw new Error(`Gemini hashtag generation failed: ${error.message}`);
    }
    return generatedHashtags;
  }
}
