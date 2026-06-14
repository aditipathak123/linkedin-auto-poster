import { generateWithGemini, runLangChainTextAgent } from "./integrations.js";
import { buildAgentCard, clampWords, stripCodeFences } from "./agentUtils.js";

const AGENT_CARD = buildAgentCard(
  "Content Optimization Agent",
  "Improves clarity, rhythm, engagement, and quality while preserving facts.",
  [
    "LangChain ChatPromptTemplate",
    "Gemini",
    "Developmental editor",
    "Quality critic rubric",
    "Local weak-phrase guard",
    "Final voice polish",
    "Factual preservation checklist",
  ]
);

const WEAK_PHRASES = [
  "productive week",
  "consistency is key",
  "learned a lot",
  "each problem was",
  "each presented a unique challenge",
  "completed ",
  "grind never stops",
];

function localQualityWarnings(post = "", analysis = {}) {
  const text = String(post).toLowerCase();
  const warnings = WEAK_PHRASES.filter((phrase) => text.includes(phrase));
  const conceptSignals = analysis.learningSignals?.problemConcepts || analysis.learningArc?.conceptFocus || [];

  if (conceptSignals.length && !conceptSignals.some((concept) => text.includes(String(concept).toLowerCase().split(",")[0]))) {
    warnings.push("missing concept-specific learning reflection");
  }

  if (!/(debug|pattern|clarity|stuck|confus|patient|discipline|practice|implementation|thinking|understand)/i.test(post)) {
    warnings.push("missing human learning moment");
  }

  if (String(post).split(/\n\s*\n/).filter(Boolean).length < 3) {
    warnings.push("too few story paragraphs");
  }

  return warnings;
}

function parseQuality(value = "") {
  const cleaned = stripCodeFences(value);
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        score: Number(parsed.score || 0),
        verdict: parsed.verdict || "needs_revision",
        issues: Array.isArray(parsed.issues) ? parsed.issues : [],
        revisionBrief: parsed.revisionBrief || "",
      };
    } catch {
      // Use fallback below.
    }
  }

  return {
    score: 6,
    verdict: "needs_revision",
    issues: ["Could not parse quality output"],
    revisionBrief: cleaned || "Make the post more specific and story-driven.",
  };
}

function applyLocalWarningsToQuality(quality, localWarnings = []) {
  if (!localWarnings.length || quality.score <= 7) {
    return quality;
  }

  return {
    ...quality,
    score: 7,
    verdict: "needs_revision",
    issues: [...quality.issues, ...localWarnings],
    revisionBrief: `${quality.revisionBrief || "Revise the post."} Fix these local warnings: ${localWarnings.join("; ")}.`,
  };
}

async function buildDevelopmentalRevisionBrief(rawPost, analysis = {}, options = {}) {
  const systemPrompt = [
    "You are a developmental editor for developer LinkedIn posts.",
    "Before rewriting, diagnose exactly how to make this post feel stronger, more human, and more technically meaningful.",
    "",
    "Return a concise editor brief with:",
    "- best hook angle",
    "- concept depth to add",
    "- human learning moment to surface",
    "- sentence/phrasing to remove",
    "- final reader feeling",
    "",
    "Do not invent facts. Do not write the final post.",
  ].join("\n");
  const humanPrompt = [
    "Analysis context:",
    "{analysisContext}",
    "",
    "Draft post:",
    "{draft}",
  ].join("\n");
  const variables = {
    analysisContext: JSON.stringify(analysis || {}, null, 2),
    draft: String(rawPost || "").trim(),
  };

  try {
    return await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Developmental Brief`,
      systemPrompt,
      humanPrompt,
      variables,
      temperature: options.briefTemperature ?? 0.28,
      maxOutputTokens: options.briefMaxOutputTokens ?? 500,
    });
  } catch {
    return generateWithGemini(`${systemPrompt}\n\nAnalysis context:\n${variables.analysisContext}\n\nDraft post:\n${variables.draft}`, {
      temperature: options.briefTemperature ?? 0.28,
      maxOutputTokens: options.briefMaxOutputTokens ?? 500,
    });
  }
}

async function reviewContentQuality(post, analysis = {}, options = {}) {
  const localWarnings = localQualityWarnings(post, analysis);
  const systemPrompt = [
    "You are the quality critic inside a LinkedIn Content Optimization Agent.",
    "Be strict. A post that only reports numbers is not good enough.",
    "Score the post against this rubric:",
    "- Specific verified details from activity.",
    "- Clear storytelling arc.",
    "- Concept depth: the post explains what became stronger and why it matters.",
    "- Student relatability: the post feels honest about learning, debugging, uncertainty, or discipline.",
    "- Practical takeaway.",
    "- Human, confident, non-generic tone.",
    "- No fake claims or hype.",
    "- Good LinkedIn readability.",
    "",
    "Hard scoring rules:",
    "- If the post could fit any student by swapping numbers, score at most 6.",
    "- If it does not mention concepts/skills strengthened when concept data exists, score at most 6.",
    "- If it sounds like AI marketing copy, score at most 6.",
    "- If it invents facts, verdict must be needs_revision.",
    "- If it lacks a reflective learning moment, score at most 7.",
    "- If local warnings are present, address them in revisionBrief.",
    "",
    "Return valid JSON only:",
    "{",
    '  "score": 1-10,',
    '  "verdict": "approved" or "needs_revision",',
    '  "issues": ["short issue list"],',
    '  "revisionBrief": "specific instruction for the optimizer if revision is needed"',
    "}",
  ].join("\n");
  const humanPrompt = [
    "Verified achievements:",
    "{achievements}",
    "",
    "Learning context:",
    "{learningContext}",
    "",
    "Local warnings:",
    "{localWarnings}",
    "",
    "Post:",
    "{post}",
  ].join("\n");
  const variables = {
    achievements: (analysis.achievements || []).map((item) => `- ${item}`).join("\n"),
    learningContext: JSON.stringify(
      {
        learningSignals: analysis.learningSignals || {},
        learningArc: analysis.learningArc || {},
        platformNarrative: analysis.platformNarrative || {},
      },
      null,
      2
    ),
    localWarnings: localWarnings.join("\n") || "None",
    post,
  };

  try {
    const result = await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Quality Critic`,
      systemPrompt,
      humanPrompt,
      variables,
      temperature: options.qualityTemperature ?? 0.25,
      maxOutputTokens: options.qualityMaxOutputTokens ?? 450,
    });

    return applyLocalWarningsToQuality(parseQuality(result), localWarnings);
  } catch {
    const result = await generateWithGemini(
      `${systemPrompt}\n\nVerified achievements:\n${variables.achievements}\n\nLearning context:\n${variables.learningContext}\n\nLocal warnings:\n${variables.localWarnings}\n\nPost:\n${post}`,
      {
        temperature: options.qualityTemperature ?? 0.25,
        maxOutputTokens: options.qualityMaxOutputTokens ?? 450,
      }
    );

    return applyLocalWarningsToQuality(parseQuality(result), localWarnings);
  }
}

async function optimizeDraft(rawPost, options = {}) {
  const sanitizedInput = String(rawPost || "").replace(/#[A-Za-z0-9_]+/g, "").trim();
  if (!sanitizedInput) {
    throw new Error("Content Optimization Agent received an empty draft from Gemini");
  }
  const revisionBrief = options.revisionBrief || "No additional revision brief.";
  const developmentalBrief =
    options.developmentalBrief ||
    (await buildDevelopmentalRevisionBrief(sanitizedInput, options.analysis, options));
  const systemPrompt = [
    "You are a LinkedIn post editor agent for developer updates.",
    "Polish the draft while preserving factual accuracy exactly.",
    "Your target is a genuine, high-level student/developer reflection, not a generic progress caption.",
    "Think like a developmental editor and a senior engineer at the same time.",
    "",
    "Editing checklist:",
    "- Improve clarity, rhythm, and readability.",
    "- Keep the same achievements and meaning.",
    "- Remove repetition, filler, and generic hype.",
    "- Do not add new metrics, claims, companies, dates, awards, or links.",
    "- If the draft is too short or plain, expand it into a stronger storytelling post using only the same facts.",
    "- Make the post feel like a thoughtful weekly reflection with concrete concept growth.",
    "- Add a human learning moment when supported: debugging, confusion becoming clarity, pattern recognition, patience, or disciplined practice.",
    "- Make another student feel the journey is relatable, without becoming emotional drama.",
    "- Mention strengthened concepts if they are present in verified achievements or analysis.",
    "- Replace abstract claims with concrete learning language.",
    "- Make the first sentence strong enough to stop a LinkedIn scroll.",
    "- Make the last sentence feel like a clear next step, not a generic ending.",
    "- Remove flat status-update phrasing like 'Completed X problems using Y'. Turn it into a reflective story.",
    "- Ensure the final post has a hook, context, concept-growth takeaway, and next step.",
    "- Use 4 short paragraphs separated by blank lines unless the draft is already exceptionally strong.",
    "- Keep the post human, warm, and professional.",
    "- Sound research-minded in observation and reflection, but never claim degrees, papers, labs, or research roles unless verified.",
    "- Target 150 to 220 words.",
    "- Do not add hashtags.",
    "- Return only the final post text.",
    "- Ban these weak phrases: productive week, consistency is key, each problem was a unique challenge, completed X problems using Y, learned a lot.",
  ].join("\n");
  const humanPrompt = "Revision brief:\n{revisionBrief}\n\nDevelopmental editor brief:\n{developmentalBrief}\n\nAnalysis context:\n{analysisContext}\n\nDraft post:\n{draft}";

  try {
    const text = await runLangChainTextAgent({
      agentName: AGENT_CARD.name,
      systemPrompt,
      humanPrompt,
      variables: {
        draft: sanitizedInput,
        revisionBrief,
        developmentalBrief,
        analysisContext: JSON.stringify(options.analysis || {}, null, 2),
      },
      temperature: options.temperature ?? 0.72,
      maxOutputTokens: options.maxOutputTokens ?? 900,
    });

    const cleanedText = stripCodeFences(text);
    if (!cleanedText) {
      throw new Error("Gemini returned an empty optimized post");
    }
    return clampWords(cleanedText, 220);
  } catch (error) {
    const text = await generateWithGemini(`${systemPrompt}\n\nRevision brief:\n${revisionBrief}\n\nDevelopmental editor brief:\n${developmentalBrief}\n\nAnalysis context:\n${JSON.stringify(options.analysis || {}, null, 2)}\n\nDraft post:\n${sanitizedInput}`, {
      temperature: options.temperature ?? 0.72,
      maxOutputTokens: options.maxOutputTokens ?? 900,
    });
    const cleanedText = stripCodeFences(text);
    if (!cleanedText) {
      throw new Error(`Gemini optimization failed: ${error.message}`);
    }
    return clampWords(cleanedText, 220);
  }
}

async function finalVoicePolish(post, options = {}) {
  const warnings = localQualityWarnings(post, options.analysis);
  const systemPrompt = [
    "You are the final voice polish agent.",
    "Improve sentence rhythm, specificity, and emotional clarity while preserving every factual claim.",
    "",
    "Rules:",
    "- Keep 4 short paragraphs.",
    "- Keep 150 to 220 words.",
    "- No hashtags.",
    "- No bullets.",
    "- Do not add new metrics or claims.",
    "- If warnings exist, fix them directly.",
    "- Make the language sound like a thoughtful student/developer, not a template.",
    "- Return only the final post text.",
  ].join("\n");
  const humanPrompt = [
    "Warnings:",
    "{warnings}",
    "",
    "Analysis context:",
    "{analysisContext}",
    "",
    "Post:",
    "{post}",
  ].join("\n");
  const variables = {
    warnings: warnings.join("\n") || "None",
    analysisContext: JSON.stringify(options.analysis || {}, null, 2),
    post,
  };

  try {
    const text = await runLangChainTextAgent({
      agentName: `${AGENT_CARD.name} Final Voice Polish`,
      systemPrompt,
      humanPrompt,
      variables,
      temperature: options.polishTemperature ?? 0.42,
      maxOutputTokens: options.maxOutputTokens ?? 900,
    });
    return clampWords(stripCodeFences(text), 220);
  } catch {
    const text = await generateWithGemini(
      `${systemPrompt}\n\nWarnings:\n${variables.warnings}\n\nAnalysis context:\n${variables.analysisContext}\n\nPost:\n${post}`,
      {
        temperature: options.polishTemperature ?? 0.42,
        maxOutputTokens: options.maxOutputTokens ?? 900,
      }
    );
    return clampWords(stripCodeFences(text), 220);
  }
}

export async function contentOptimizationAgent(rawPost, options = {}) {
  const developmentalBrief = await buildDevelopmentalRevisionBrief(rawPost, options.analysis, options);
  let candidate = await optimizeDraft(rawPost, { ...options, developmentalBrief });
  let latestQuality = await reviewContentQuality(candidate, options.analysis, options);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (latestQuality.score >= 8.5 && latestQuality.verdict !== "needs_revision") {
      return candidate;
    }

    candidate = await optimizeDraft(candidate, {
      ...options,
      developmentalBrief,
      revisionBrief:
        latestQuality.revisionBrief ||
        "Make the post more specific, emotionally honest, concept-rich, and less generic.",
      temperature: Math.max(0.62, (options.temperature ?? 0.72) - attempt * 0.08),
    });
    latestQuality = await reviewContentQuality(candidate, options.analysis, options);
  }

  return finalVoicePolish(candidate, options);
}
