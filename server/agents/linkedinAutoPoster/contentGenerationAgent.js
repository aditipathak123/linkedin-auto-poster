import { generateWithGemini, runLangChainTextAgent } from "./integrations.js";
import { buildAgentCard, clampWords, stripCodeFences } from "./agentUtils.js";

const AGENT_CARD = buildAgentCard(
  "Content Generation Agent",
  "Plans and transforms verified developer activity into a professional LinkedIn story.",
  [
    "LangChain ChatPromptTemplate",
    "Gemini",
    "Narrative strategy planner",
    "3-candidate writer",
    "Editorial judge",
    "Final repair guard",
    "Style memory context",
    "Factuality guardrails",
  ]
);

const WEAK_OUTPUT_PATTERNS = [
  /productive week/i,
  /consistency is key/i,
  /learned a lot/i,
  /each problem (was|presented)/i,
  /completed \d+/i,
  /this week i completed/i,
  /using c\+\+, mysql, and java/i,
];

function parseStrategy(value = "") {
  const cleaned = stripCodeFences(value);
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      throw new Error("Gemini returned invalid strategy JSON");
    }
  }

  throw new Error(`Gemini did not return a valid strategy JSON object: ${cleaned.slice(0, 160)}`);
}

function buildPromptFromTemplate(systemPrompt, humanPrompt, variables) {
  return `${systemPrompt}\n\n${Object.entries(variables).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, value),
    humanPrompt
  )}`;
}

function parseCandidates(value = "") {
  const cleaned = stripCodeFences(value);
  const matches = [...cleaned.matchAll(/<POST_(\d+)>\s*([\s\S]*?)\s*<\/POST_\1>/g)];

  if (matches.length) {
    return matches.map((match) => match[2].trim()).filter(Boolean);
  }

  return cleaned
    .split(/\n\s*(?:---+|POST\s+\d+:|Option\s+\d+:)\s*/i)
    .map((item) => item.trim())
    .filter((item) => item.split(/\s+/).length > 40)
    .slice(0, 3);
}

function parseSelectedIndex(value = "") {
  const match = String(value).match(/[123]/);
  return match ? Number(match[0]) - 1 : 0;
}

function getGenerationWarnings(post = "", analysisVariables = {}) {
  const text = String(post);
  const lowerText = text.toLowerCase();
  const warnings = WEAK_OUTPUT_PATTERNS.filter((pattern) => pattern.test(text)).map((pattern) => `weak phrase: ${pattern}`);
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const paragraphCount = text.split(/\n\s*\n/).filter(Boolean).length;
  const learningSignals = lowerText.includes("debug") || lowerText.includes("pattern") || lowerText.includes("clarity") || lowerText.includes("understand") || lowerText.includes("practice");

  if (wordCount < 130) warnings.push("too short for genuine storytelling");
  if (paragraphCount < 3) warnings.push("missing paragraph-based story structure");
  if (!learningSignals) warnings.push("missing human learning signal");
  if (!/#/.test(analysisVariables.achievements || "") && lowerText.includes("#")) warnings.push("hashtags should not be inside generated body");
  if (!/(concept|array|hash|sql|pointer|dynamic|graph|tree|implementation|debug|pattern|problem)/i.test(text)) {
    warnings.push("missing concept or skill depth");
  }

  return warnings;
}

async function buildContentStrategy(analysis, options = {}) {
  const achievements = Array.isArray(analysis.achievements) ? analysis.achievements : [];
  const systemPrompt = [
    "You are the strategy brain inside a developer LinkedIn Content Generation Agent.",
    "Before writing the post, create a sharp narrative plan that feels like it came from a serious research-minded student/developer.",
    "",
    "Rules:",
    "- Use only verified achievements.",
    "- Make the angle specific to the available platforms and metrics.",
    "- Convert metrics into meaning: concepts strengthened, discipline built, and questions for the next week.",
    "- Make the post relatable to students who are learning in public.",
    "- Avoid generic motivational language and AI-sounding self-praise.",
    "- Do not invent facts.",
    "- Return valid JSON only.",
    "",
    "JSON schema:",
    "{",
    '  "hook": "one strong opening idea",',
    '  "narrativeArc": "how the story should move from progress to learning",',
    '  "emotionalCore": "the real human feeling behind the week, grounded and not dramatic",',
    '  "readerPromise": "what another student should feel after reading",',
    '  "takeaway": "one practical learning",',
    '  "nextStep": "one forward-looking action",',
    '  "signatureLine": "one memorable reflective sentence that can appear in the post",',
    '  "conceptThesis": "one sentence connecting the activity to deeper technical growth",',
    '  "contrast": "what the post should avoid becoming, e.g. a scoreboard",',
    '  "readerTakeaway": "what a student should remember after reading",',
    '  "tone": "tone guidance",',
    '  "mustMention": ["specific verified details to include"],',
    '  "conceptFocus": ["concepts or skills that got stronger"],',
    '  "paragraphPlan": ["paragraph 1 intent", "paragraph 2 intent", "paragraph 3 intent", "paragraph 4 intent"],',
    '  "avoid": ["phrases or claims to avoid"]',
    "}",
  ].join("\n");
  const humanPrompt = [
    "Primary theme: {primaryTheme}",
    "Recommended angle: {recommendedAngle}",
    "Insight tags: {insightTags}",
    "Platform narrative:",
    "{platformNarrative}",
    "Learning signals:",
    "{learningSignals}",
    "Learning arc:",
    "{learningArc}",
    "Achievements:",
    "{achievements}",
  ].join("\n");
  const variables = {
    primaryTheme: analysis.primaryTheme || "Consistent learning and building",
    recommendedAngle: analysis.recommendedAngle || "Show progress and one practical takeaway.",
    insightTags: (analysis.insightTags || []).join(", ") || "learning",
    platformNarrative: Object.values(analysis.platformNarrative || {}).filter(Boolean).join("\n") || "No platform narrative available.",
    learningSignals: JSON.stringify(analysis.learningSignals || {}, null, 2),
    learningArc: JSON.stringify(analysis.learningArc || {}, null, 2),
    achievements: achievements.map((item) => `- ${item}`).join("\n"),
  };

  try {
    const result = await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Strategy Planner`,
      systemPrompt,
      humanPrompt,
      variables,
      temperature: options.strategyTemperature ?? 0.48,
      maxOutputTokens: options.strategyMaxOutputTokens ?? 800,
    });

    return parseStrategy(result);
  } catch {
    const result = await generateWithGemini(
      buildPromptFromTemplate(systemPrompt, humanPrompt, variables),
      {
        temperature: options.strategyTemperature ?? 0.48,
        maxOutputTokens: options.strategyMaxOutputTokens ?? 800,
      }
    );

    return parseStrategy(result);
  }
}

async function generateCandidateSet(variables, options = {}) {
  const systemPrompt = [
    "You are a premium LinkedIn storytelling agent for developers and students.",
    "Create 3 different post candidates that feel personal, intelligent, and useful, while using verified facts only.",
    "",
    "Voice:",
    "- First person.",
    "- Serious but warm.",
    "- Reflective, not preachy.",
    "- Advanced learner energy: observe patterns, explain concepts, name the learning loop.",
    "- Never claim a degree, research role, college, company, award, or milestone unless it appears in verified achievements.",
    "",
    "Structure:",
    "- Each candidate must be exactly 4 paragraphs.",
    "- Each candidate must be 150 to 220 words.",
    "- Paragraph 1: start with a human learning moment, then connect it to the strongest verified activity.",
    "- Paragraph 2: describe the actual practice loop across platforms. Mention GitHub/LeetCode/Codeforces/CodeChef only if present.",
    "- Paragraph 3: name the concepts/skills strengthened and explain why they matter.",
    "- Paragraph 4: close with a next experiment or intention for the coming week.",
    "",
    "Must feel genuine:",
    "- Add one grounded feeling: uncertainty, debugging patience, pattern recognition, slow clarity, or disciplined repetition.",
    "- Make the post relatable to students who are trying to become better developers.",
    "- Show growth from activity, not ego from numbers.",
    "- Use a small but vivid learning detail: a pattern clicked, a bug exposed a gap, SQL/DSA thinking got sharper, or implementation became cleaner.",
    "- The post should feel like a learning log from someone who is serious about mastery.",
    "- Make every number serve a sentence about growth.",
    "",
    "Hard bans:",
    "- No hashtags.",
    "- No bullet list.",
    "- No generic caption.",
    "- No fake achievements.",
    "- Do not write: productive week, consistency is key, learned a lot, each problem was a unique challenge, completed X problems using Y.",
    "- Do not start with 'This week I completed'.",
    "",
    "Candidate styles:",
    "- POST_1: reflective and student-relatable.",
    "- POST_2: concept-depth and research-minded.",
    "- POST_3: polished professional story with a strong hook.",
    "",
    "Quality examples:",
    "- Weak: 'Completed 18 LeetCode problems using C++, MySQL, and Java.'",
    "- Strong: 'The number is less important than what repeated practice exposed: I am getting better at noticing when a problem is really about state, frequency, or careful data filtering.'",
    "",
    "Output format exactly:",
    "<POST_1>",
    "candidate 1",
    "</POST_1>",
    "<POST_2>",
    "candidate 2",
    "</POST_2>",
    "<POST_3>",
    "candidate 3",
    "</POST_3>",
  ].join("\n");
  const humanPrompt = [
    "Primary theme: {primaryTheme}",
    "Activity confidence score: {confidenceScore}/10",
    "Summary: {summary}",
    "",
    "Style memory references:",
    "{styleContext}",
    "",
    "Content strategy plan:",
    "{strategy}",
    "",
    "Platform narrative:",
    "{platformNarrative}",
    "",
    "Learning signals:",
    "{learningSignals}",
    "",
    "Learning arc:",
    "{learningArc}",
    "",
    "Verified achievements:",
    "{achievements}",
  ].join("\n");

  try {
    return await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Candidate Writer`,
      systemPrompt,
      humanPrompt,
      variables,
      temperature: options.temperature ?? 0.88,
      maxOutputTokens: options.maxOutputTokens ?? 1800,
    });
  } catch {
    return generateWithGemini(buildPromptFromTemplate(systemPrompt, humanPrompt, variables), {
      temperature: options.temperature ?? 0.88,
      maxOutputTokens: options.maxOutputTokens ?? 1800,
    });
  }
}

async function selectBestCandidate(candidates = [], variables, options = {}) {
  if (candidates.length <= 1) {
    return candidates[0] || "";
  }

  const systemPrompt = [
    "You are the editor-in-chief of a developer LinkedIn multi-agent workflow.",
    "Choose the best candidate for a genuine, high-quality student/developer LinkedIn post.",
    "",
    "Selection rubric:",
    "- Feels human and relatable, not robotic.",
    "- Turns metrics into learning insight.",
    "- Names concepts/skills when supported.",
    "- Has a clear story arc.",
    "- Avoids hype, fake claims, and generic motivation.",
    "- Would make another student feel encouraged and understood.",
    "",
    "Return only one number: 1, 2, or 3.",
  ].join("\n");
  const humanPrompt = [
    "Strategy:",
    "{strategy}",
    "",
    "Learning arc:",
    "{learningArc}",
    "",
    "Candidate 1:",
    "{candidate1}",
    "",
    "Candidate 2:",
    "{candidate2}",
    "",
    "Candidate 3:",
    "{candidate3}",
  ].join("\n");
  const selectVariables = {
    ...variables,
    candidate1: candidates[0] || "",
    candidate2: candidates[1] || "",
    candidate3: candidates[2] || "",
  };

  try {
    const result = await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Candidate Judge`,
      systemPrompt,
      humanPrompt,
      variables: selectVariables,
      temperature: options.judgeTemperature ?? 0.15,
      maxOutputTokens: 20,
    });
    return candidates[parseSelectedIndex(result)] || candidates[0];
  } catch {
    const result = await generateWithGemini(buildPromptFromTemplate(systemPrompt, humanPrompt, selectVariables), {
      temperature: options.judgeTemperature ?? 0.15,
      maxOutputTokens: 20,
    });
    return candidates[parseSelectedIndex(result)] || candidates[0];
  }
}

async function elevateDraft(draft, variables, options = {}) {
  const systemPrompt = [
    "You are the final rewrite agent for a developer LinkedIn post.",
    "Your job is to make the draft more appealing, more human, and more concept-rich without inventing anything.",
    "",
    "Rewrite requirements:",
    "- Keep verified metrics and platforms accurate.",
    "- Improve the hook so it feels like a real learner reflecting, not an announcement.",
    "- Make the concepts feel meaningful: what changed in thinking, debugging, or implementation?",
    "- Make the post emotionally appealing without being dramatic.",
    "- Add one memorable sentence that could make a student pause and think.",
    "- Make the writing feel less like a template and more like a real weekly reflection.",
    "- Prefer precise verbs: noticed, debugged, simplified, traced, compared, refactored, connected.",
    "- Add warmth and student relatability, but keep it professional.",
    "- Keep exactly 4 short paragraphs.",
    "- Keep 150 to 220 words.",
    "- No hashtags, no bullets, no fake claims.",
    "- Remove weak phrases: productive week, consistency is key, learned a lot, each problem was unique, completed X problems.",
    "- If the draft is already good, still make the language sharper and more memorable.",
    "- Return only the final post body.",
  ].join("\n");
  const humanPrompt = [
    "Strategy:",
    "{strategy}",
    "",
    "Learning arc:",
    "{learningArc}",
    "",
    "Verified achievements:",
    "{achievements}",
    "",
    "Draft to elevate:",
    "{draft}",
  ].join("\n");
  const rewriteVariables = {
    ...variables,
    draft: stripCodeFences(draft),
  };

  try {
    return await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Final Rewrite`,
      systemPrompt,
      humanPrompt,
      variables: rewriteVariables,
      temperature: options.rewriteTemperature ?? 0.68,
      maxOutputTokens: options.maxOutputTokens ?? 1000,
    });
  } catch {
    return generateWithGemini(buildPromptFromTemplate(systemPrompt, humanPrompt, rewriteVariables), {
      temperature: options.rewriteTemperature ?? 0.68,
      maxOutputTokens: options.maxOutputTokens ?? 1000,
    });
  }
}

async function repairFinalPost(post, variables, warnings = [], options = {}) {
  if (!warnings.length) {
    return post;
  }

  const systemPrompt = [
    "You are the emergency repair editor for a LinkedIn Auto-Poster generation agent.",
    "The current post still has quality warnings. Repair it without inventing facts.",
    "",
    "Repair goals:",
    "- Remove every weak/generic phrase.",
    "- Add concept depth using only the provided learning signals and achievements.",
    "- Add one natural student-relatable learning moment.",
    "- Keep exactly 4 short paragraphs.",
    "- Keep 150 to 220 words.",
    "- No hashtags, bullets, fake claims, or degree claims.",
    "- Make the hook stronger and the closing more intentional.",
    "- Return only the repaired post.",
  ].join("\n");
  const humanPrompt = [
    "Warnings to fix:",
    "{warnings}",
    "",
    "Learning arc:",
    "{learningArc}",
    "",
    "Learning signals:",
    "{learningSignals}",
    "",
    "Verified achievements:",
    "{achievements}",
    "",
    "Post to repair:",
    "{post}",
  ].join("\n");
  const repairVariables = {
    ...variables,
    warnings: warnings.join("\n"),
    post,
  };

  try {
    return await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Final Repair`,
      systemPrompt,
      humanPrompt,
      variables: repairVariables,
      temperature: options.repairTemperature ?? 0.58,
      maxOutputTokens: options.maxOutputTokens ?? 1000,
    });
  } catch {
    return generateWithGemini(buildPromptFromTemplate(systemPrompt, humanPrompt, repairVariables), {
      temperature: options.repairTemperature ?? 0.58,
      maxOutputTokens: options.maxOutputTokens ?? 1000,
    });
  }
}

export async function contentGenerationAgent(analysis, options = {}) {
  const achievements = Array.isArray(analysis.achievements) ? analysis.achievements : [];
  const meaningfulAchievements = achievements.filter(
    (item) => item && !/^no major activity detected/i.test(String(item))
  );

  if (!meaningfulAchievements.length) {
    throw new Error("No verified coding activity found. Connect at least one platform or fetch activity before generating a Gemini post.");
  }

  const strategy = await buildContentStrategy(analysis, options);
  const variables = {
    primaryTheme: analysis.primaryTheme || "Consistent learning and building",
    confidenceScore: String(analysis.confidenceScore ?? 1),
    summary: analysis.summary || meaningfulAchievements.slice(0, 4).join("; "),
    styleContext: options.styleContext || "No previous style memory provided.",
    strategy: JSON.stringify(strategy, null, 2),
    learningSignals: JSON.stringify(analysis.learningSignals || {}, null, 2),
    learningArc: JSON.stringify(analysis.learningArc || {}, null, 2),
    platformNarrative: Object.values(analysis.platformNarrative || {}).filter(Boolean).join("\n") || "No platform narrative available.",
    achievements: meaningfulAchievements.map((item) => `- ${item}`).join("\n"),
  };
  const candidateOutput = await generateCandidateSet(variables, options);
  const candidates = parseCandidates(candidateOutput);
  const selectedDraft = await selectBestCandidate(candidates.length ? candidates : [candidateOutput], variables, options);
  const elevatedDraft = await elevateDraft(selectedDraft, variables, options);
  const initialText = stripCodeFences(elevatedDraft);
  const repairedDraft = await repairFinalPost(initialText, variables, getGenerationWarnings(initialText, variables), options);
  const cleanedText = stripCodeFences(repairedDraft);

  if (!cleanedText) {
    throw new Error("Gemini returned an empty generated post");
  }

  return clampWords(cleanedText, 220);
}
