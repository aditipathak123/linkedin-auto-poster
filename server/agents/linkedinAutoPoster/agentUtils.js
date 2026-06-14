export function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function compactText(value = "") {
  return String(value).trim().replace(/\s+/g, " ");
}

export function isRateLimitError(error) {
  return error?.status === 429 || String(error?.message || "").includes("429");
}

export function stripCodeFences(value = "") {
  return String(value)
    .replace(/^```(?:text|markdown)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

export function clampWords(value = "", maxWords = 180) {
  const words = compactText(value).split(" ").filter(Boolean);

  if (words.length <= maxWords) {
    return value.trim();
  }

  return `${words.slice(0, maxWords).join(" ")}...`;
}

export function scoreAchievements(achievements = []) {
  const text = achievements.join(" ").toLowerCase();
  let score = achievements.length;

  ["built", "shipped", "solved", "learned", "integrated", "published", "contributed"].forEach((signal) => {
    if (text.includes(signal)) {
      score += 1;
    }
  });

  return Math.min(10, score);
}

export function buildAgentCard(name, role, tools = []) {
  return {
    name,
    role,
    tools,
    framework: "LangChain JS",
  };
}
