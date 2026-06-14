import env from "../../config/env.js";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    const error = new Error(`Request failed ${response.status}: ${body}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return response.json();
}

export async function generateWithGemini(prompt, options = {}) {
  if (env.gemini.useLangChain) {
    const langChainResult = await generateWithLangChain(prompt, options);

    if (langChainResult) {
      return langChainResult;
    }
  }

  const apiKey = options.apiKey || env.gemini.apiKey || requireEnv("GEMINI_API_KEY");
  const model = options.model || env.gemini.model || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const data = await requestJson(url, {
    method: "POST",
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        maxOutputTokens: options.maxOutputTokens ?? 900,
      },
    }),
  });

  return (
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text)
      .join("")
      .trim() || ""
  );
}

export async function generateWithLangChain(prompt, options = {}) {
  try {
    return runLangChainTextAgent({
      agentName: "Gemini Text Agent",
      systemPrompt: "You are a helpful AI assistant.",
      humanPrompt: "{prompt}",
      variables: { prompt },
      ...options,
    });
  } catch (error) {
    if (env.gemini.requireLangChain) {
      throw error;
    }

    return "";
  }
}

export async function runLangChainTextAgent(options = {}) {
  const { ChatPromptTemplate } = await import("@langchain/core/prompts");
  const { StringOutputParser } = await import("@langchain/core/output_parsers");
  const { RunnableSequence } = await import("@langchain/core/runnables");
  const { ChatGoogleGenerativeAI } = await import("@langchain/google-genai");

  const apiKey = options.apiKey || env.gemini.apiKey || requireEnv("GEMINI_API_KEY");
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", `${options.systemPrompt}\n\nAgent: ${options.agentName || "LinkedIn Auto-Poster Agent"}`],
    ["human", options.humanPrompt],
  ]);
  const model = new ChatGoogleGenerativeAI({
    apiKey,
    model: options.model || env.gemini.model || DEFAULT_GEMINI_MODEL,
    temperature: options.temperature ?? 0.7,
    maxOutputTokens: options.maxOutputTokens ?? 900,
  });

  const chain = RunnableSequence.from([prompt, model, new StringOutputParser()]);
  return (await chain.invoke(options.variables || {})).trim();
}

export async function getGitHubActivity(username, token, sinceDate) {
  if (!username) {
    return [];
  }

  const since = sinceDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const data = await requestJson(`https://api.github.com/users/${username}/events?per_page=100`, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  return data
    .filter((event) => new Date(event.created_at) >= new Date(since))
    .map((event) => ({
      type: event.type,
      repository: event.repo?.name,
      createdAt: event.created_at,
      commits: event.payload?.commits?.length || 0,
      action: event.payload?.action,
      title: event.payload?.pull_request?.title || event.payload?.issue?.title,
    }));
}

export async function publishToLinkedIn(accessToken, authorUrn, text) {
  if (!accessToken || !authorUrn) {
    throw new Error("LinkedIn access token and author URN are required to publish");
  }

  return requestJson("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      author: authorUrn,
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: { text },
          shareMediaCategory: "NONE",
        },
      },
      visibility: {
        "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
      },
    }),
  });
}
